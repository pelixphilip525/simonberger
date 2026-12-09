import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { accessibleCommission, toDraft } from "@/lib/commissions";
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
  const nextStatus = access.row.paymentStatus === "PAID" ? "PAYMENT_CONFIRMED" : "SUBMITTED";
  const updated = await prisma.commission.update({
    where: { id },
    data: {
      status: nextStatus,
      submittedAt: new Date(),
      userId: session?.id || access.row.userId,
      paymentStatus: access.row.payableCents && access.row.paymentStatus === "NOT_DUE" ? "UNPAID" : access.row.paymentStatus,
    },
    include: { uploads: true },
  });
  await prisma.statusEvent.create({
    data: { commissionId: id, fromStatus: "DRAFT", toStatus: nextStatus, note: "Commission submitted." },
  });
  await audit({ actorId: session?.id, action: "commission.submit", entityType: "Commission", entityId: id });
  const settings = await getSettings();
  await sendMail({
    to: contact.email,
    subject: `Commission ${updated.reference}`,
    text: `Your commission request ${updated.reference} has been received.\n\nThe studio will review your references before confirming a price or a schedule.\n\n${siteUrl()}/commissions/confirmation/${updated.reference}`,
  }).catch(() => undefined);
  if (settings.contact.email) {
    await sendMail({
      to: settings.contact.email,
      subject: `New commission ${updated.reference}`,
      text: `${contact.name} submitted ${updated.reference}.`,
    }).catch(() => undefined);
  }
  return NextResponse.json(toDraft(updated));
}
