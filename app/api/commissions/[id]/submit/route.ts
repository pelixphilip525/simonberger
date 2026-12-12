import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { accessibleCommission, toDraft } from "@/lib/commissions";
import { audit } from "@/lib/audit";
import { sendMail, siteUrl } from "@/lib/email";
import { getSettings } from "@/lib/settings";
import { calculateCommissionEstimate, getActivePricingRules } from "@/lib/commission-pricing";
import { calculateShippingFromSwitzerland, payableFromEstimateRange } from "@/lib/shipping-calc";
import { jsonError, sameOrigin } from "@/lib/utils";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(request)) return jsonError("The request was rejected.", 403);
  const { id } = await context.params;
  const access = await accessibleCommission(id);
  if (!access) return jsonError("Not found.", 404);
  if (access.row.status !== "DRAFT") return NextResponse.json(toDraft(access.row));
  const contact = (access.row.contact || {}) as Record<string, string>;
  if (!contact.name || !contact.email || !contact.line1 || !contact.city || !contact.country) {
    return jsonError("Add your contact details before submitting.");
  }
  if (access.row.description.trim().length < 10) return jsonError("Describe the work before submitting.");
  const session = await getSession();

  // System-calculated artwork price + freight from Switzerland — no admin quote gate.
  const [rules, options] = await Promise.all([
    getActivePricingRules(),
    prisma.commissionOption.findMany({ where: { active: true } }).catch(() => []),
  ]);
  const config = (access.row.configuration || {}) as Record<string, string>;
  const byId = new Map(options.map((o) => [o.id, o.label]));
  const selectedLabels: Record<string, string | undefined> = {};
  for (const [groupKey, value] of Object.entries(config)) {
    if (!value) continue;
    selectedLabels[groupKey] = byId.get(value) || value;
  }
  const estimate = calculateCommissionEstimate(selectedLabels, rules);
  const artworkCents = payableFromEstimateRange(estimate.estimatedMinCents, estimate.estimatedMaxCents);

  let shippingCents = 0;
  let shippingLabel = "";
  try {
    const shipping = calculateShippingFromSwitzerland(contact.country, [
      {
        // Commission crates are typically substantial; use scale hints when available.
        weightKg: null,
        widthCm: null,
        heightCm: null,
        depthCm: null,
        quantity: 1,
      },
    ]);
    shippingCents = shipping.shippingCents;
    shippingLabel = shipping.label;
  } catch {
    shippingCents = 0;
  }

  const payableCents =
    access.row.payableCents && access.row.payableCents > 0
      ? access.row.payableCents
      : artworkCents != null
        ? artworkCents + shippingCents
        : null;

  const nextStatus = access.row.paymentStatus === "PAID" ? "PAYMENT_CONFIRMED" : "SUBMITTED";
  const timelineParts = [
    access.row.timelineNote || "",
    artworkCents != null
      ? `System estimate artwork ${Math.round(artworkCents / 100)} USD` +
        (shippingCents > 0 ? ` + freight ${Math.round(shippingCents / 100)} USD (${shippingLabel || "Switzerland origin"}).` : ".")
      : "Custom quotation still required for this configuration.",
  ].filter(Boolean);

  const updated = await prisma.commission.update({
    where: { id },
    data: {
      status: nextStatus,
      submittedAt: new Date(),
      userId: session?.id || access.row.userId,
      payableCents,
      timelineNote: timelineParts.join(" "),
      paymentStatus:
        payableCents && payableCents > 0
          ? access.row.paymentStatus === "PAID"
            ? "PAID"
            : "UNPAID"
          : access.row.paymentStatus,
    },
    include: { uploads: true },
  });
  await prisma.statusEvent.create({
    data: {
      commissionId: id,
      fromStatus: "DRAFT",
      toStatus: nextStatus,
      note:
        payableCents != null
          ? `Commission submitted. Payable amount ${payableCents} cents set from system estimate.`
          : "Commission submitted. Awaiting custom quotation.",
    },
  });
  await audit({ actorId: session?.id, action: "commission.submit", entityType: "Commission", entityId: id });
  const settings = await getSettings();
  await sendMail({
    to: contact.email,
    subject: `Commission ${updated.reference}`,
    text: [
      `Your commission request ${updated.reference} has been received.`,
      "",
      payableCents
        ? `Calculated amount due: $${(payableCents / 100).toFixed(0)} USD (artwork estimate + shipping from Switzerland). You can pay immediately from your confirmation page.`
        : "This configuration needs a custom studio quotation before payment opens.",
      "",
      `${siteUrl()}/commissions/confirmation/${updated.reference}`,
    ].join("\n"),
  }).catch(() => undefined);
  if (settings.contact.email) {
    await sendMail({
      to: settings.contact.email,
      subject: `New commission ${updated.reference}`,
      text: `${contact.name} submitted ${updated.reference}${payableCents ? ` · payable $${(payableCents / 100).toFixed(0)}` : ""}.`,
    }).catch(() => undefined);
  }
  return NextResponse.json(toDraft(updated));
}
