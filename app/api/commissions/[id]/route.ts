import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { accessibleCommission, toDraft } from "@/lib/commissions";
import { sanitizeContact } from "@/lib/commissions";
import { cleanText, jsonError, sameOrigin } from "@/lib/utils";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const access = await accessibleCommission(id);
  if (!access) return jsonError("Not found.", 404);
  return NextResponse.json(toDraft(access.row));
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(request)) return jsonError("The request was rejected.", 403);
  const { id } = await context.params;
  const access = await accessibleCommission(id);
  if (!access) return jsonError("Not found.", 404);
  if (!["DRAFT", "SUBMITTED"].includes(access.row.status) || access.row.paymentStatus === "PAID") {
    return jsonError("This commission can no longer be edited.");
  }
  const body = await request.json().catch(() => ({}));
  const updated = await prisma.commission.update({
    where: { id },
    data: {
      description: cleanText(String(body?.description ?? access.row.description), 8000),
      instructions: cleanText(String(body?.instructions ?? access.row.instructions), 4000),
      configuration: body?.configuration || access.row.configuration || {},
      contact: body?.contact ? sanitizeContact(body.contact) : access.row.contact || {},
    },
    include: { uploads: true },
  });
  return NextResponse.json(toDraft(updated));
}

/** Discard an unfinished draft so a fresh brief can start clean. */
export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(request)) return jsonError("The request was rejected.", 403);
  const { id } = await context.params;
  const access = await accessibleCommission(id);
  if (!access) return jsonError("Not found.", 404);
  if (access.row.status !== "DRAFT") {
    return jsonError("Only draft commissions can be discarded.");
  }
  if (access.row.paymentStatus === "PAID") {
    return jsonError("A paid commission cannot be discarded.");
  }
  await prisma.payment.updateMany({ where: { commissionId: id }, data: { commissionId: null } }).catch(() => undefined);
  await prisma.commission.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
