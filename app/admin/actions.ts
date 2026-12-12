"use server";

import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { hashToken, requireAdmin } from "@/lib/auth";
import { finishAdminMutation, runAdminMutation } from "@/lib/admin-notice";
import { audit } from "@/lib/audit";
import { saveSetting, getSettings, type Settings } from "@/lib/settings";
import { sendMail, siteUrl } from "@/lib/email";
import { dollarsToCents, cleanText, formatWhen, slugify } from "@/lib/utils";
import { ADDRESS_FORMAT_INFO, findCryptoOption, isValidAddressFormat } from "@/lib/crypto-methods";
import { isAddress } from "viem";
import { verifyPayment } from "@/lib/payments";
import { MAX_UPLOAD_BYTES, sniffFile } from "@/lib/files";
import { randomBytes } from "crypto";

function money(value: FormDataEntryValue | null) {
  const text = String(value || "").trim();
  if (!text) return null;
  return dollarsToCents(text);
}

export async function saveProduct(formData: FormData) {
  return runAdminMutation(async () => {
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
    await finishAdminMutation({
      notice: "product-saved",
      paths: ["/admin/products", `/admin/products/${product.id}`, `/works/${product.slug}`],
      // New works must land on the edit page; edits stay put.
      redirectTo: id ? undefined : `/admin/products/${product.id}`,
    });
  });
}

export async function archiveProduct(formData: FormData) {
  return runAdminMutation(async () => {
    const admin = await requireAdmin();
    const id = String(formData.get("id"));
    await prisma.product.update({ where: { id }, data: { published: false, availability: "ARCHIVED" } });
    await audit({ actorId: admin.id, action: "product.archive", entityType: "Product", entityId: id });
    await finishAdminMutation({
      notice: "archived",
      paths: ["/admin/products", "/works"],
      redirectTo: formData.get("stay") === "1" ? undefined : "/admin/products",
    });
  });
}

export async function toggleProductPublished(formData: FormData) {
  return runAdminMutation(async () => {
    const admin = await requireAdmin();
    const id = String(formData.get("id"));
    const existing = await prisma.product.findUnique({ where: { id }, select: { id: true, slug: true, published: true } });
    if (!existing) throw new Error("Artwork not found.");
    const published = !existing.published;
    await prisma.product.update({ where: { id }, data: { published } });
    await audit({
      actorId: admin.id,
      action: published ? "product.publish" : "product.unpublish",
      entityType: "Product",
      entityId: id,
    });
    await finishAdminMutation({
      notice: published ? "published" : "unpublished",
      paths: ["/admin/products", `/admin/products/${id}`, "/works", `/works/${existing.slug}`],
    });
  });
}

export async function duplicateProduct(formData: FormData) {
  return runAdminMutation(async () => {
    const admin = await requireAdmin();
    const id = String(formData.get("id"));
    const source = await prisma.product.findUnique({
      where: { id },
      include: { images: { orderBy: { sortOrder: "asc" } } },
    });
    if (!source) throw new Error("Artwork not found.");

    const suffix = Date.now().toString(36).slice(-4);
    const newSlug = `${source.slug}-copy-${suffix}`.slice(0, 80);
    const created = await prisma.product.create({
      data: {
        slug: newSlug,
        title: `${source.title} (Copy)`,
        categoryId: source.categoryId,
        priceCents: source.priceCents,
        currency: source.currency,
        availability: source.availability,
        published: false,
        featured: false,
        isUnique: source.isUnique,
        editionInfo: source.editionInfo,
        material: source.material,
        widthCm: source.widthCm,
        heightCm: source.heightCm,
        depthCm: source.depthCm,
        weightKg: source.weightKg,
        year: source.year,
        shippingNotes: source.shippingNotes,
        credit: source.credit,
        description: source.description,
        sortOrder: source.sortOrder + 1,
      },
    });

    for (const img of source.images) {
      await prisma.productImage.create({
        data: {
          productId: created.id,
          storageKey: img.storageKey,
          alt: img.alt,
          sortOrder: img.sortOrder,
        },
      });
    }

    await audit({ actorId: admin.id, action: "product.duplicate", entityType: "Product", entityId: created.id });
    await finishAdminMutation({ notice: "duplicated", paths: ["/admin/products"] });
  });
}

export async function deleteProduct(formData: FormData) {
  return runAdminMutation(async () => {
    const admin = await requireAdmin();
    const id = String(formData.get("id"));
    const existing = await prisma.product.findUnique({
      where: { id },
      select: { id: true, slug: true, _count: { select: { orderItems: true } } },
    });
    if (!existing) throw new Error("Artwork not found.");

    if (existing._count.orderItems > 0) {
      await prisma.product.update({ where: { id }, data: { published: false, availability: "ARCHIVED" } });
      await audit({ actorId: admin.id, action: "product.archive", entityType: "Product", entityId: id });
      await finishAdminMutation({
        notice: "delete-blocked",
        paths: ["/admin/products", "/works", `/works/${existing.slug}`],
      });
      return;
    }

    await prisma.product.delete({ where: { id } });
    await audit({ actorId: admin.id, action: "product.delete", entityType: "Product", entityId: id });
    await finishAdminMutation({
      notice: "deleted",
      paths: ["/admin/products", "/works", `/works/${existing.slug}`],
    });
  });
}

/** Renumbers a work's photographs 0..n so sortOrder matches the order shown on the site. */
async function renumberProductImages(productId: string, firstId?: string) {
  const images = await prisma.productImage.findMany({ where: { productId }, orderBy: { sortOrder: "asc" } });
  const ordered = firstId
    ? [firstId, ...images.map((image) => image.id).filter((id) => id !== firstId)]
    : images.map((image) => image.id);
  await prisma.$transaction(
    ordered.map((id, index) => prisma.productImage.update({ where: { id }, data: { sortOrder: index } })),
  );
}

/** Moves one photograph to the front, making it the main image on the website. */
export async function setMainProductImage(formData: FormData) {
  return runAdminMutation(async () => {
    const admin = await requireAdmin();
    const imageId = String(formData.get("imageId") || "");
    const image = await prisma.productImage.findUnique({
      where: { id: imageId },
      include: { product: { select: { id: true, slug: true } } },
    });
    if (!image) throw new Error("That photograph no longer exists.");
    await renumberProductImages(image.productId, image.id);
    await audit({ actorId: admin.id, action: "product.image_main", entityType: "Product", entityId: image.productId });
    await finishAdminMutation({
      notice: "main-updated",
      paths: ["/admin/products", `/admin/products/${image.productId}`, `/works/${image.product.slug}`],
    });
  });
}

/**
 * Removes a photograph from the work. The file itself is kept, because past orders
 * may still reference the same storage key.
 */
export async function removeProductImage(formData: FormData) {
  return runAdminMutation(async () => {
    const admin = await requireAdmin();
    const imageId = String(formData.get("imageId") || "");
    const image = await prisma.productImage.findUnique({
      where: { id: imageId },
      include: { product: { select: { id: true, slug: true } } },
    });
    if (!image) return;
    await prisma.productImage.delete({ where: { id: image.id } });
    await renumberProductImages(image.productId);
    await audit({ actorId: admin.id, action: "product.image_remove", entityType: "Product", entityId: image.productId });
    await finishAdminMutation({
      notice: "image-removed",
      paths: ["/admin/products", `/admin/products/${image.productId}`, `/works/${image.product.slug}`],
    });
  });
}

export async function updateOrder(formData: FormData) {
  return runAdminMutation(async () => {
    const admin = await requireAdmin();
    const id = String(formData.get("id"));
    const order = await prisma.order.findUnique({ where: { id } });
    if (!order) throw new Error("Order not found.");
    const status = String(formData.get("status") || order.status);
    // Payment Confirmed may only be set once a payment is verified (order is PAID).
    if (status === "PAYMENT_CONFIRMED" && order.status !== "PAYMENT_CONFIRMED" && order.paymentStatus !== "PAID") {
      await finishAdminMutation({ notice: "payment-not-verified", paths: [`/admin/orders/${id}`] });
      return;
    }
    // Prevent reverting a PAID order backwards to an earlier fulfilment stage.
    const ORDER_FLOW = ["RECEIVED", "PAYMENT_CONFIRMED", "DESIGN_PREPARATION", "PRODUCTION", "INSPECTION", "DISPATCHED", "DELIVERED"];
    if (order.paymentStatus === "PAID" && status !== "CANCELLED") {
      const curIdx = ORDER_FLOW.indexOf(order.status);
      const nextIdx = ORDER_FLOW.indexOf(status);
      if (nextIdx !== -1 && (status === "RECEIVED" || (curIdx !== -1 && nextIdx < curIdx))) {
        throw new Error("Paid orders cannot be reverted to an earlier stage.");
      }
    }

    const isPaid = order.paymentStatus === "PAID";
    const shippingText = String(formData.get("shipping") ?? "");
    const shippingCents = isPaid
      ? order.shippingCents
      : shippingText.trim() === ""
        ? null
        : dollarsToCents(shippingText.trim());
    const taxCents = order.taxCents || 0;

    let subtotal = order.subtotalCents;
    const quoted = isPaid ? "" : String(formData.get("price") || "").trim();
    if (quoted) subtotal = dollarsToCents(quoted) || 0;
    const nextTotal = isPaid ? order.totalCents : shippingCents == null ? null : subtotal + shippingCents + taxCents;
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
    await finishAdminMutation({ notice: "order-updated", paths: [`/admin/orders/${id}`, "/admin/orders"] });
  });
}

export async function recordRefund(formData: FormData) {
  return runAdminMutation(async () => {
    const admin = await requireAdmin();
    const id = String(formData.get("paymentId"));
    await prisma.payment.update({
      where: { id },
      data: { status: "FAILED", failureReason: `Refund recorded by the studio. Hash: ${cleanText(String(formData.get("txHash") || ""), 80)}` },
    });
    await audit({ actorId: admin.id, action: "payment.refund-recorded", entityType: "Payment", entityId: id });
    await finishAdminMutation({ notice: "refund-recorded", paths: ["/admin/payments"] });
  });
}

export async function acceptLatePayment(formData: FormData) {
  return runAdminMutation(async () => {
    const admin = await requireAdmin();
    const id = String(formData.get("paymentId"));
    await verifyPayment(id, { ignoreExpiry: true, actorId: admin.id });
    await finishAdminMutation({ notice: "payment-accepted", paths: ["/admin/payments"], layout: true });
  });
}

export async function updateCommission(formData: FormData) {
  return runAdminMutation(async () => {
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
    await finishAdminMutation({ notice: "commission-updated", paths: [`/admin/commissions/${id}`, "/admin/commissions"] });
  });
}

export async function saveWallet(formData: FormData) {
  return runAdminMutation(async () => {
    const admin = await requireAdmin();
    const id = String(formData.get("id") || "");

    // The admin only chooses a deposit option and pastes an address. Network, token,
    // chain and decimals come from the catalog so they cannot be mistyped.
    const option = findCryptoOption(String(formData.get("option") || ""));
    if (!option) throw new Error("Choose the deposit option this wallet receives funds for.");

    const address = String(formData.get("address") || "").trim();
    const format = ADDRESS_FORMAT_INFO[option.addressFormat];
    if (!isValidAddressFormat(option.addressFormat, address)) {
      throw new Error(`Enter a valid ${option.label} address. ${format.hint}.`);
    }
    if (option.isEvm && !isAddress(address)) {
      throw new Error("This address failed the checksum check. Copy it again from your wallet.");
    }

    const existing = id ? await prisma.walletConfig.findUnique({ where: { id } }) : null;
    if (id && !existing) throw new Error("This wallet no longer exists. Reload the page and try again.");

    // One receiving address per deposit option, so customers always see one clear destination.
    const duplicate = await prisma.walletConfig.findFirst({
      where: {
        tokenSymbol: option.tokenSymbol,
        networkName: option.networkName,
        ...(existing ? { NOT: { id: existing.id } } : {}),
      },
      select: { id: true },
    });
    if (duplicate) throw new Error(`${option.label} already has a receiving wallet. Edit that wallet instead.`);

    // The stored RPC endpoint is only used by the legacy on-chain verifier. Keep it only when the network is unchanged.
    const sameNetwork = !!existing && existing.networkName === option.networkName && existing.chainId === option.chainId;

    const data = {
      label: option.label,
      networkName: option.networkName,
      chainId: option.chainId,
      rpcUrl: existing && sameNetwork ? existing.rpcUrl : "",
      tokenSymbol: option.tokenSymbol,
      ratePair: `${option.tokenSymbol}-USD`,
      tokenContract: option.tokenContract,
      decimals: option.decimals,
      address,
      minConfirmations: existing?.minConfirmations ?? 2,
      active: formData.get("active") === "on",
    };
    const row = existing
      ? await prisma.walletConfig.update({ where: { id: existing.id }, data })
      : await prisma.walletConfig.create({ data });
    await audit({ actorId: admin.id, action: "wallet.save", entityType: "Wallet", entityId: row.id });
    await finishAdminMutation({ notice: "wallet-saved", paths: ["/admin/wallets"], layout: true });
  });
}

export async function saveContent(formData: FormData) {
  return runAdminMutation(async () => {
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
    await finishAdminMutation({ notice: "content-saved", paths: ["/", "/admin/content"] });
  });
}

export async function saveOption(formData: FormData) {
  return runAdminMutation(async () => {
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
    await finishAdminMutation({ notice: "option-saved", paths: ["/admin/pricing", "/commissions/new"] });
  });
}

export async function saveShipping(formData: FormData) {
  return runAdminMutation(async () => {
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
    await finishAdminMutation({ notice: "shipping-saved", paths: ["/admin/shipping"] });
  });
}

/** Marks one contact message as read (read=true) or unread (read=false). */
export async function setMessageRead(formData: FormData) {
  return runAdminMutation(async () => {
    await requireAdmin();
    const id = cleanText(String(formData.get("id") || ""), 80);
    const filter = String(formData.get("filter") || "all");
    if (!id) redirect("/admin/messages");
    const read = formData.get("read") === "true";
    await prisma.contactMessage.updateMany({ where: { id }, data: { readAt: read ? new Date() : null } });
    const qs = filter === "all" ? "" : `filter=${filter}&`;
    await finishAdminMutation({
      notice: read ? "marked-read" : "marked-unread",
      paths: ["/admin/messages"],
      layout: true,
      redirectTo: `/admin/messages?${qs}open=${id}#message-${id}`,
    });
  });
}

/** Marks every unread contact message as read. */
export async function markAllMessagesRead() {
  return runAdminMutation(async () => {
    await requireAdmin();
    await prisma.contactMessage.updateMany({ where: { readAt: null }, data: { readAt: new Date() } });
    await finishAdminMutation({ notice: "all-read", paths: ["/admin/messages"], layout: true });
  });
}

/**
 * Emails a reply to the sender of a contact message and stores it on the message.
 * Replies go to the studio address, so the visitor's answer reaches the studio inbox.
 */
export async function replyToMessage(formData: FormData) {
  return runAdminMutation(async () => {
    const admin = await requireAdmin();
    const id = cleanText(String(formData.get("id") || ""), 80);
    const filter = String(formData.get("filter") || "all");
    if (!id) redirect("/admin/messages");
    const openPath = `/admin/messages?${filter === "all" ? "" : `filter=${filter}&`}open=${id}#message-${id}`;

    const body = cleanText(String(formData.get("body") || ""), 5000);
    if (!body) {
      await finishAdminMutation({ notice: "empty", paths: ["/admin/messages"], redirectTo: openPath });
      return;
    }

    const message = await prisma.contactMessage.findUnique({ where: { id } });
    if (!message) redirect("/admin/messages");

    const settings = await getSettings();
    const quoted = message.message
      .split("\n")
      .map((line) => `> ${line}`)
      .join("\n");
    const text = [
      `Hello ${message.name},`,
      "",
      body,
      "",
      "Warm regards,",
      "Simon Berger Studio",
      "",
      "---",
      `You wrote on ${formatWhen(message.createdAt, true)}:`,
      quoted,
    ].join("\n");

    let delivered: boolean;
    try {
      const result = await sendMail({
        to: message.email,
        subject: `Re: ${message.topic}`,
        text,
        replyTo: settings.contact.email || undefined,
      });
      delivered = result.delivered;
    } catch (error) {
      console.error("Reply email failed:", error);
      await finishAdminMutation({ notice: "failed", paths: ["/admin/messages"], redirectTo: openPath });
      return;
    }

    // Raw SQL: MessageReply is newer than the generated Prisma client (see schema.prisma).
    await prisma.$executeRaw`
      INSERT INTO "MessageReply" ("id", "messageId", "body", "sentTo", "delivered", "createdAt")
      VALUES (${randomBytes(12).toString("hex")}, ${id}, ${body}, ${message.email}, ${delivered}, NOW())
    `;
    if (!message.readAt) {
      await prisma.contactMessage.update({ where: { id }, data: { readAt: new Date() } });
    }
    await audit({ actorId: admin.id, action: "message.reply", entityType: "ContactMessage", entityId: id });
    await finishAdminMutation({
      notice: delivered ? "sent" : "saved",
      paths: ["/admin/messages"],
      layout: true,
      redirectTo: `/admin/messages?${filter === "all" ? "" : `filter=${filter}&`}open=${id}#message-${id}`,
    });
  });
}

/* ---------- Customers ---------- */

function customerPath(id: string, notice?: string) {
  return `/admin/customers/${id}${notice ? `?notice=${notice}` : ""}`;
}

/** Name, email and phone. Email is the sign-in, so it must stay unique. */
export async function updateCustomer(formData: FormData) {
  return runAdminMutation(async () => {
    const admin = await requireAdmin();
    const id = cleanText(String(formData.get("id") || ""), 80);
    if (!id) redirect("/admin/customers");
    const name = cleanText(String(formData.get("name") || ""), 120);
    const email = cleanText(String(formData.get("email") || ""), 160).toLowerCase();
    const phone = cleanText(String(formData.get("phone") || ""), 40) || null;
    if (name.length < 2) {
      await finishAdminMutation({ notice: "name", paths: [`/admin/customers/${id}`] });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      await finishAdminMutation({ notice: "email", paths: [`/admin/customers/${id}`] });
      return;
    }
    const taken = await prisma.user.findFirst({ where: { email, NOT: { id } }, select: { id: true } });
    if (taken) {
      await finishAdminMutation({ notice: "email-taken", paths: [`/admin/customers/${id}`] });
      return;
    }

    await prisma.user.update({ where: { id }, data: { name, email, phone } });
    await audit({ actorId: admin.id, action: "customer.update", entityType: "User", entityId: id });
    await finishAdminMutation({ notice: "saved", paths: [`/admin/customers/${id}`, "/admin/customers"] });
  });
}

/** Switches a collector between CUSTOMER and ADMIN. Their sessions end so the new role applies at once. */
export async function setCustomerRole(formData: FormData) {
  return runAdminMutation(async () => {
    const admin = await requireAdmin();
    const id = cleanText(String(formData.get("id") || ""), 80);
    if (!id) redirect("/admin/customers");
    const role = String(formData.get("role") || "");
    if (role !== "CUSTOMER" && role !== "ADMIN") {
      await finishAdminMutation({ notice: "role", paths: [`/admin/customers/${id}`] });
      return;
    }
    if (id === admin.id) {
      await finishAdminMutation({ notice: "self", paths: [`/admin/customers/${id}`] });
      return;
    }

    await prisma.user.update({ where: { id }, data: { role } });
    await prisma.session.updateMany({ where: { userId: id, revokedAt: null }, data: { revokedAt: new Date() } });
    await audit({ actorId: admin.id, action: "customer.role", entityType: "User", entityId: id });
    await finishAdminMutation({ notice: "role-saved", paths: [`/admin/customers/${id}`, "/admin/customers"] });
  });
}

/** Emails a one-hour password reset link, the same link the public "forgot password" form sends. */
export async function sendCustomerPasswordReset(formData: FormData) {
  return runAdminMutation(async () => {
    const admin = await requireAdmin();
    const id = cleanText(String(formData.get("id") || ""), 80);
    if (!id) redirect("/admin/customers");
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) redirect("/admin/customers");

    const token = randomBytes(24).toString("hex");
    await prisma.authToken.create({
      data: {
        userId: user.id,
        purpose: "RESET",
        tokenHash: hashToken(token),
        expiresAt: new Date(Date.now() + 60 * 60 * 1000),
      },
    });
    const sent = await sendMail({
      to: user.email,
      subject: "Reset your password",
      text: `The studio has sent you a link to reset your password:\n${siteUrl()}/reset-password?token=${token}\n\nThis link expires in one hour. If you did not expect this email, you can ignore it.`,
    }).then(() => true, () => false);
    await audit({ actorId: admin.id, action: "customer.password_reset", entityType: "User", entityId: user.id });
    await finishAdminMutation({ notice: sent ? "reset-sent" : "reset-failed", paths: [`/admin/customers/${id}`] });
  });
}

/** Ends every active session for a collector, on all devices. */
export async function signOutCustomer(formData: FormData) {
  return runAdminMutation(async () => {
    const admin = await requireAdmin();
    const id = cleanText(String(formData.get("id") || ""), 80);
    if (!id) redirect("/admin/customers");
    if (id === admin.id) {
      await finishAdminMutation({ notice: "self", paths: [`/admin/customers/${id}`] });
      return;
    }

    await prisma.session.updateMany({ where: { userId: id, revokedAt: null }, data: { revokedAt: new Date() } });
    await audit({ actorId: admin.id, action: "customer.sign_out_all", entityType: "User", entityId: id });
    await finishAdminMutation({ notice: "signed-out", paths: [`/admin/customers/${id}`] });
  });
}

/** Suspends or reactivates an account. A suspended collector cannot sign in or use an existing session. */
export async function setCustomerSuspended(formData: FormData) {
  return runAdminMutation(async () => {
    const admin = await requireAdmin();
    const id = cleanText(String(formData.get("id") || ""), 80);
    if (!id) redirect("/admin/customers");
    const suspend = formData.get("suspend") === "true";
    if (id === admin.id) {
      await finishAdminMutation({ notice: "self", paths: [`/admin/customers/${id}`] });
      return;
    }

    const when = suspend ? new Date() : null;
    // Raw SQL: suspendedAt is newer than the generated Prisma client (see schema.prisma).
    await prisma.$executeRaw`UPDATE "User" SET "suspendedAt" = CAST(${when} AS TIMESTAMP(3)) WHERE "id" = ${id}`;
    if (suspend) {
      await prisma.session.updateMany({ where: { userId: id, revokedAt: null }, data: { revokedAt: new Date() } });
    }
    await audit({
      actorId: admin.id,
      action: suspend ? "customer.suspend" : "customer.reactivate",
      entityType: "User",
      entityId: id,
    });
    await finishAdminMutation({
      notice: suspend ? "suspended" : "reactivated",
      paths: [`/admin/customers/${id}`, "/admin/customers"],
    });
  });
}

function numberOrNull(value: FormDataEntryValue | null) {
  const text = String(value || "").trim();
  if (!text) return null;
  const number = Number(text);
  return Number.isFinite(number) ? number : null;
}
