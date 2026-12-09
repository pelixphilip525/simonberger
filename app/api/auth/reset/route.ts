import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { SUSPENDED_MESSAGE, clearSession, createSession, hashPassword, hashToken, isSuspended } from "@/lib/auth";
import { jsonError, sameOrigin } from "@/lib/utils";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return jsonError("The request was rejected.", 403);
  const body = await request.json().catch(() => null);
  const token = String(body?.token || "");
  const password = String(body?.password || "");
  if (password.length < 10 || password.length > 200 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return jsonError("Use a password of at least 10 characters, with a letter and a number.");
  }
  const row = await prisma.authToken.findUnique({ where: { tokenHash: hashToken(token) } });
  if (!row || row.purpose !== "RESET" || row.usedAt || row.expiresAt < new Date()) return jsonError("This reset link is no longer valid.");
  if (await isSuspended(row.userId)) return jsonError(SUSPENDED_MESSAGE, 403);
  await prisma.$transaction([
    prisma.user.update({ where: { id: row.userId }, data: { passwordHash: await hashPassword(password) } }),
    prisma.authToken.update({ where: { id: row.id }, data: { usedAt: new Date() } }),
    prisma.session.updateMany({ where: { userId: row.userId, revokedAt: null }, data: { revokedAt: new Date() } }),
  ]);
  const user = await prisma.user.findUnique({ where: { id: row.userId } });
  if (!user) return jsonError("Account not found.", 404);
  await clearSession().catch(() => undefined);
  await createSession(user.id, user.role);
  return NextResponse.json({ ok: true });
}
