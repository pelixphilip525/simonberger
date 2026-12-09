"use server";

import { revalidatePath } from "next/cache";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { saveSetting, getSettings, type Settings } from "@/lib/settings";
import { dollarsToCents, cleanText, slugify } from "@/lib/utils";
import { assertAddress, assertPublicHttps } from "@/lib/chain";
import { verifyPayment } from "@/lib/payments";
import { MAX_UPLOAD_BYTES, sniffFile } from "@/lib/files";
import { randomBytes } from "crypto";

function money(value: FormDataEntryValue | null) {
  const text = String(value || "").trim();
  if (!text) return null;
  return dollarsToCents(text);
}

export async function saveProduct(formData: FormData) {
  const admin = await requireAdmin();
  const id = String(formData.get("id") || "");
  const title = cleanText(String(formData.get("title") || ""), 160);
  const slug = slugify(String(formData.get("slug") || title));
  const categoryId = String(formData.get("categoryId") || "");
  if (!title || !slug || !categoryId) throw new Error("Title, slug, and category are required.");
  const data = {
    title,
    slug,
    categoryId,
    description: cleanText(String(formData.get("description") || ""), 8000),
    material: cleanText(String(formData.get("material") || ""), 160) || null,
    widthCm: numberOrNull(formData.get("widthCm")),
    heightCm: numberOrNull(formData.get("heightCm")),
    depthCm: numberOrNull(formData.get("depthCm")),
    weightKg: numberOrNull(formData.get("weightKg")),
    year: numberOrNull(formData.get("year")) ? Math.round(numberOrNull(formData.get("year"))!) : null,
    editionInfo: cleanText(String(formData.get("editionInfo") || ""), 160) || null,
    availability: String(formData.get("availability") || "ON_REQUEST"),
    priceCents: money(formData.get("price")),
    featured: formData.get("featured") === "on",
    published: formData.get("published") === "on",
    isUnique: formData.get("isUnique") === "on",
    shippingNotes: cleanText(String(formData.get("shippingNotes") || ""), 1000),
    credit: cleanText(String(formData.get("credit") || ""), 160) || null,
  };
  const product = id
    ? await prisma.product.update({ where: { id }, data })
    : await prisma.product.create({ data });
  const file = formData.get("image");
  if (file instanceof File && file.size > 0) {
    if (file.size > MAX_UPLOAD_BYTES) throw new Error("Image must be under 20 MB.");
    const buffer = Buffer.from(await file.arrayBuffer());
    const sniffed = sniffFile(buffer, file.name);
    if (!sniffed || !sniffed.mime.startsWith("image/")) throw new Error("Upload a photograph.");
    const name = `${randomBytes(8).toString("hex")}${sniffed.ext}`;
    const dir = path.join(process.cwd(), "storage", "uploads", "products");
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, name), buffer);
    const count = await prisma.productImage.count({ where: { productId: product.id } });
    await prisma.productImage.create({
      data: { productId: product.id, storageKey: `upload/products/${name}`, alt: title, sortOrder: count },
    });
  }
  await audit({ actorId: admin.id, action: "product.save", entityType: "Product", entityId: product.id });
  revalidatePath("/admin/products");
  revalidatePath(`/works/${product.slug}`);
  redirect(`/admin/products/${product.id}`);
}

export async function archiveProduct(formData: FormData) {
  const admin = await requireAdmin();
  const id = String(formData.get("id"));
  await prisma.product.update({ where: { id }, data: { published: false, availability: "ARCHIVED" } });
  await audit({ actorId: admin.id, action: "product.archive", entityType: "Product", entityId: id });
  revalidatePath("/admin/products");
}

export async function updateOrder(formData: FormData) {
  const admin = await requireAdmin();
  const id = String(formData.get("id"));
  const order = await prisma.order.findUnique({ where: { id } });
  if (!order) throw new Error("Order not found.");
  const status = String(formData.get("status") || order.status);
  const shippingText = String(formData.get("shipping") ?? "");
  const shippingCents = shippingText.trim() === "" ? null : dollarsToCents(shippingText.trim());
  const taxCents = order.taxCents || 0;
  const totalCents = order.kind === "ACQUISITION" && shippingCents == null && order.subtotalCents === 0
    ? (formData.get("price") ? dollarsToCents(String(formData.get("price"))) : null)
    : shippingCents == null ? null : order.subtotalCents + (formData.get("price") ? dollarsToCents(String(formData.get("price")))! - order.subtotalCents : 0) + shippingCents + taxCents;

  let subtotal = order.subtotalCents;
  const quoted = String(formData.get("price") || "").trim();
  if (quoted) subtotal = dollarsToCents(quoted) || 0;
  const nextTotal = shippingCents == null ? null : subtotal + shippingCents + taxCents;
  const paymentStatus = order.paymentStatus === "PAID"
    ? "PAID"
    : nextTotal == null
      ? "AWAITING_QUOTE"
      : order.paymentStatus === "NOT_REQUIRED" && !quoted
        ? "NOT_REQUIRED"
        : "UNPAID";

  await prisma.order.update({
    where: { id },
    data: {
      status,
      subtotalCents: subtotal,
      shippingCents,
      totalCents: nextTotal,
      paymentStatus: quoted || order.kind === "PURCHASE" ? paymentStatus : order.paymentStatus,
      internalNotes: cleanText(String(formData.get("internalNotes") || ""), 8000),
    },
  });
  if (status !== order.status) {
    await prisma.statusEvent.create({ data: { orderId: id, fromStatus: order.status, toStatus: status, actorId: admin.id } });
  }
  const carrier = cleanText(String(formData.get("carrier") || ""), 80);
  const tracking = cleanText(String(formData.get("tracking") || ""), 120);
  if (carrier || tracking) {
    await prisma.shipment.upsert({
      where: { orderId: id },
      create: { orderId: id, carrier, trackingNumber: tracking, shippedAt: status === "DISPATCHED" ? new Date() : null },
      update: { carrier, trackingNumber: tracking },
    });
  }
  await audit({ actorId: admin.id, action: "order.update", entityType: "Order", entityId: id });
  revalidatePath(`/admin/orders/${id}`);
}

export async function recordRefund(formData: FormData) {
  const admin = await requireAdmin();
  const id = String(formData.get("paymentId"));
  await prisma.payment.update({
    where: { id },
    data: { status: "FAILED", failureReason: `Refund recorded by the studio. Hash: ${cleanText(String(formData.get("txHash") || ""), 80)}` },
  });
  await audit({ actorId: admin.id, action: "payment.refund-recorded", entityType: "Payment", entityId: id });
}

export async function acceptLatePayment(formData: FormData) {
  const admin = await requireAdmin();
  const id = String(formData.get("paymentId"));
  await verifyPayment(id, { ignoreExpiry: true, actorId: admin.id });
  revalidatePath("/admin/payments");
}

export async function updateCommission(formData: FormData) {
  const admin = await requireAdmin();
  const id = String(formData.get("id"));
  const current = await prisma.commission.findUnique({ where: { id } });
  if (!current) throw new Error("Commission not found.");
  const status = String(formData.get("status") || current.status);
  const payable = money(formData.get("payable"));
  await prisma.commission.update({
    where: { id },
    data: {
      status,
      payableCents: payable,
      paymentStatus: current.paymentStatus === "PAID" ? "PAID" : payable ? "UNPAID" : current.paymentStatus,
      timelineNote: cleanText(String(formData.get("timeline") || ""), 500) || null,
      internalNotes: cleanText(String(formData.get("internalNotes") || ""), 8000),
    },
  });
  if (status !== current.status) {
    await prisma.statusEvent.create({ data: { commissionId: id, fromStatus: current.status, toStatus: status, actorId: admin.id } });
  }
  const reply = cleanText(String(formData.get("reply") || ""), 4000);
  if (reply) {
    await prisma.message.create({ data: { commissionId: id, authorId: admin.id, authorRole: "ADMIN", body: reply } });
  }
  await audit({ actorId: admin.id, action: "commission.update", entityType: "Commission", entityId: id });
  revalidatePath(`/admin/commissions/${id}`);
}

export async function saveWallet(formData: FormData) {
  const admin = await requireAdmin();
  const rpcUrl = String(formData.get("rpcUrl") || "").trim();
  const address = assertAddress(String(formData.get("address") || "").trim());
  assertPublicHttps(rpcUrl);
  const data = {
    label: cleanText(String(formData.get("label") || ""), 80),
    networkName: cleanText(String(formData.get("networkName") || ""), 80),
    chainId: Number(formData.get("chainId")),
    rpcUrl,
    tokenSymbol: cleanText(String(formData.get("tokenSymbol") || ""), 16).toUpperCase(),
    ratePair: cleanText(String(formData.get("ratePair") || ""), 24).toUpperCase(),
    tokenContract: cleanText(String(formData.get("tokenContract") || ""), 80) || null,
    decimals: Number(formData.get("decimals") || 18),
    address,
    minConfirmations: Number(formData.get("minConfirmations") || 2),
    active: formData.get("active") === "on",
  };
  const id = String(formData.get("id") || "");
  const row = id
    ? await prisma.walletConfig.update({ where: { id }, data })
    : await prisma.walletConfig.create({ data });
  await audit({ actorId: admin.id, action: "wallet.save", entityType: "Wallet", entityId: row.id });
  revalidatePath("/admin/wallets");
}

export async function saveContent(formData: FormData) {
  await requireAdmin();
  const current = await getSettings();
  const brand: Settings["brand"] = {
    ...current.brand,
    monogram: cleanText(String(formData.get("monogram") || current.brand.monogram), 8),
    name: cleanText(String(formData.get("name") || ""), 80),
    studio: cleanText(String(formData.get("studio") || ""), 40),
    legalName: cleanText(String(formData.get("legalName") || ""), 120),
  };
  const contact: Settings["contact"] = {
    email: cleanText(String(formData.get("email") || ""), 160),
    phone: cleanText(String(formData.get("phone") || ""), 40),
    address: cleanText(String(formData.get("address") || ""), 400),
    hours: cleanText(String(formData.get("hours") || ""), 160),
  };
  const homepage: Settings["homepage"] = {
    ...current.homepage,
    heroTitle: String(formData.get("heroTitle") || current.homepage.heroTitle).slice(0, 200),
    heroText: cleanText(String(formData.get("heroText") || ""), 600),
    processTitle: cleanText(String(formData.get("processTitle") || ""), 120),
    processText: cleanText(String(formData.get("processText") || ""), 2000),
    commissionTitle: cleanText(String(formData.get("commissionTitle") || ""), 120),
    commissionText: cleanText(String(formData.get("commissionText") || ""), 600),
    artistText: cleanText(String(formData.get("artistText") || ""), 1000),
    footerText: cleanText(String(formData.get("footerText") || ""), 300),
  };
  const about = { title: cleanText(String(formData.get("aboutTitle") || ""), 120), body: String(formData.get("aboutBody") || "").slice(0, 8000) };
  const policies = { ...current.policies };
  for (const key of ["shipping", "returns", "privacy", "terms", "payment"]) {
    const value = String(formData.get(`policy_${key}`) || "").trim();
    if (value) policies[key] = value.slice(0, 12000);
  }
  await saveSetting("brand", brand);
  await saveSetting("contact", contact);
  await saveSetting("homepage", homepage);
  await saveSetting("about", about);
  await saveSetting("policies", policies);
  await saveSetting("commissions", { chargeRateCard: formData.get("chargeRateCard") === "on" });
  revalidatePath("/");
  revalidatePath("/admin/content");
}

export async function saveOption(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") || "");
  const data = {
    groupKey: slugify(String(formData.get("groupKey") || "options")) || "options",
    groupLabel: cleanText(String(formData.get("groupLabel") || ""), 80),
    label: cleanText(String(formData.get("label") || ""), 120),
    description: cleanText(String(formData.get("description") || ""), 400),
    priceCents: money(formData.get("price")),
    active: formData.get("active") === "on",
    sortOrder: Number(formData.get("sortOrder") || 0),
  };
  if (id) await prisma.commissionOption.update({ where: { id }, data });
  else await prisma.commissionOption.create({ data });
  revalidatePath("/admin/options");
}

export async function saveShipping(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") || "");
  const data = {
    name: cleanText(String(formData.get("name") || ""), 120),
    description: cleanText(String(formData.get("description") || ""), 500),
    priceCents: money(formData.get("price")),
    countries: cleanText(String(formData.get("countries") || ""), 400).toUpperCase(),
    active: formData.get("active") === "on",
    sortOrder: Number(formData.get("sortOrder") || 0),
  };
  if (id) await prisma.shippingMethod.update({ where: { id }, data });
  else await prisma.shippingMethod.create({ data });
  revalidatePath("/admin/shipping");
}

function numberOrNull(value: FormDataEntryValue | null) {
  const text = String(value || "").trim();
  if (!text) return null;
  const number = Number(text);
  return Number.isFinite(number) ? number : null;
}
