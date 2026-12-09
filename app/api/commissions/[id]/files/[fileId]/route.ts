import { NextResponse } from "next/server";
import { unlink } from "fs/promises";
import path from "path";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { accessibleCommission, toDraft } from "@/lib/commissions";
import { safeFile, streamFile } from "@/lib/files";
import { jsonError, sameOrigin } from "@/lib/utils";

export async function GET(_request: Request, context: { params: Promise<{ id: string; fileId: string }> }) {
  const { id, fileId } = await context.params;
  const access = await accessibleCommission(id);
  if (!access) return jsonError("Not found.", 404);
  const file = access.row.uploads.find((item) => item.id === fileId);
  if (!file) return jsonError("Not found.", 404);
  const response = await streamFile("private", [id, file.storageKey], "private, no-store");
  if (!response) return jsonError("File missing.", 404);
  return response;
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string; fileId: string }> }) {
  if (!sameOrigin(request)) return jsonError("The request was rejected.", 403);
  const { id, fileId } = await context.params;
  const access = await accessibleCommission(id);
  if (!access) return jsonError("Not found.", 404);
  if (access.row.paymentStatus === "PAID") return jsonError("Files can no longer be removed.");
  const file = access.row.uploads.find((item) => item.id === fileId);
  if (!file) return jsonError("Not found.", 404);
  await prisma.commissionUpload.delete({ where: { id: fileId } });
  const target = safeFile("private", [id, file.storageKey]);
  if (target) await unlink(target).catch(() => undefined);
  const fresh = await prisma.commission.findUnique({ where: { id }, include: { uploads: true } });
  return NextResponse.json({ commission: toDraft(fresh!) });
}

export async function POST() {
  const session = await getSession();
  if (!session) return jsonError("Sign in required.", 401);
  return NextResponse.json({ ok: true });
}
