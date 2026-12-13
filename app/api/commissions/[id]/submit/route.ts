import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { accessibleCommission, toDraft } from "@/lib/commissions";
import { computeCommissionPayable } from "@/lib/commission-payable";
import { audit } from "@/lib/audit";
import { sendMail, siteUrl } from "@/lib/email";
import { getSettings } from "@/lib/settings";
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

  const config = (access.row.configuration || {}) as Record<string, string>;
  const quote = await computeCommissionPayable({
    configuration: config,
    country: contact.country,
  });

  const payableCents =
    access.row.payableCents && access.row.payableCents > 0 ? access.row.payableCents : quote.payableCents;

  const nextStatus = access.row.paymentStatus === "PAID" ? "PAYMENT_CONFIRMED" : "SUBMITTED";
  const timelineParts = [
    access.row.timelineNote || "",
    `System payable $${(payableCents / 100).toFixed(0)} USD (artwork $${(quote.artworkCents / 100).toFixed(0)} + freight $${(quote.shippingCents / 100).toFixed(0)} · ${quote.zoneLabel}).`,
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
        payableCents > 0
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
      note: `Commission submitted. Payable amount ${payableCents} cents set from system estimate — no admin quote required.`,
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
      `Calculated amount due: $${(payableCents / 100).toFixed(0)} USD (artwork estimate + shipping from Switzerland).`,
      "You can pay immediately — no studio price approval is required.",
      "",
      `${siteUrl()}/commissions/confirmation/${updated.reference}`,
    ].join("\n"),
  }).catch(() => undefined);
  if (settings.contact.email) {
    await sendMail({
      to: settings.contact.email,
      subject: `New commission ${updated.reference}`,
      text: `${contact.name} submitted ${updated.reference} · payable $${(payableCents / 100).toFixed(0)}.`,
    }).catch(() => undefined);
  }
  return NextResponse.json(toDraft(updated));
}
