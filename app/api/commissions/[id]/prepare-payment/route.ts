import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { accessibleCommission, toDraft } from "@/lib/commissions";
import { computeCommissionPayable } from "@/lib/commission-payable";
import { jsonError, sameOrigin } from "@/lib/utils";

/**
 * Lock system-calculated artwork + shipping on a draft so the collector can pay
 * immediately on the Payment step — no admin approval.
 */
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(request)) return jsonError("The request was rejected.", 403);
  const { id } = await context.params;
  const access = await accessibleCommission(id);
  if (!access) return jsonError("Not found.", 404);
  if (access.row.paymentStatus === "PAID") {
    return NextResponse.json({
      commission: toDraft(access.row),
      quote: {
        artworkCents: access.row.payableCents || 0,
        shippingCents: 0,
        payableCents: access.row.payableCents || 0,
      },
    });
  }

  const contact = (access.row.contact || {}) as Record<string, string>;
  if (!contact.country || contact.country.length !== 2) {
    return jsonError("Add your delivery country before payment can be calculated.", 400);
  }
  if (access.row.description.trim().length < 10) {
    return jsonError("Describe your vision before continuing to payment.", 400);
  }

  const config = (access.row.configuration || {}) as Record<string, string>;
  const quote = await computeCommissionPayable({
    configuration: config,
    country: contact.country,
  });

  const updated = await prisma.commission.update({
    where: { id },
    data: {
      payableCents: quote.payableCents,
      paymentStatus: "UNPAID",
      timelineNote: [
        access.row.timelineNote || "",
        `Payable locked: artwork $${(quote.artworkCents / 100).toFixed(0)} + shipping $${(quote.shippingCents / 100).toFixed(0)} (${quote.zoneLabel}).`,
      ]
        .filter(Boolean)
        .join(" "),
    },
    include: { uploads: true },
  });

  return NextResponse.json({
    commission: toDraft(updated),
    quote: {
      artworkCents: quote.artworkCents,
      shippingCents: quote.shippingCents,
      shippingLabel: quote.shippingLabel,
      zoneLabel: quote.zoneLabel,
      payableCents: quote.payableCents,
    },
  });
}
