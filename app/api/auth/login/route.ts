import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { SUSPENDED_MESSAGE, createSession, isSuspended, readGuestKey, verifyPassword } from "@/lib/auth";
import { mergeGuestCart } from "@/lib/checkout";
import { claimGuestCallsForUser } from "@/lib/calls";
import { audit } from "@/lib/audit";
import { rateLimit } from "@/lib/rate-limit";
import { cleanText, clientIp, jsonError, sameOrigin } from "@/lib/utils";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return jsonError("The request was rejected.", 403);
  const ip = clientIp(request.headers);
  if (!rateLimit(`login:${ip}`, 12, 15 * 60 * 1000).ok) return jsonError("Too many attempts. Try again later.", 429);

  try {
    const body = await request.json().catch(() => null);
    const email = cleanText(String(body?.email || ""), 160).toLowerCase();
    const password = String(body?.password || "");
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !(await verifyPassword(password, user.passwordHash))) return jsonError("Email or password is incorrect.", 401);
    if (await isSuspended(user.id)) return jsonError(SUSPENDED_MESSAGE, 403);

    const guest = await readGuestKey();
    await createSession(user.id, user.role);
    if (guest) await mergeGuestCart(user.id, guest).catch(() => undefined);
    await claimGuestCallsForUser(user.id, email).catch(() => undefined);
    await audit({ actorId: user.id, action: "auth.login", entityType: "User", entityId: user.id, ip });
    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        phone: user.phone,
        avatarUrl: user.avatarUrl ?? null,
        emailVerified: true,
      },
    });
  } catch (error) {
    const { isDbConnectionError, OFFLINE_MESSAGE } = await import("@/lib/db-errors");
    if (isDbConnectionError(error)) return jsonError(OFFLINE_MESSAGE, 503);
    throw error;
  }
}
