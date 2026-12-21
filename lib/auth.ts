import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { randomBytes, createHash } from "crypto";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { jwtRole, signToken } from "@/lib/session-token";
import { OfflineError, isDbConnectionError, toOfflineError } from "@/lib/db-errors";

const COOKIE = "sb_session";
const GUEST = "sb_guest";

export type SessionUser = {
  id: string;
  email: string;
  name: string;
  role: string;
  phone: string | null;
  avatarUrl: string | null;
  emailVerified: boolean;
  sessionId: string;
};

function cookieOptions(expires: Date) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires,
  };
}

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

/**
 * Suspension lives in its own column. Read it with SQL so it works even when the generated
 * Prisma client predates the column (see prisma/schema.prisma, User.suspendedAt).
 */
export async function isSuspended(userId: string) {
  const rows = await prisma.$queryRaw<{ suspendedAt: Date | null }[]>`
    SELECT "suspendedAt" FROM "User" WHERE "id" = ${userId}
  `;
  return Boolean(rows[0]?.suspendedAt);
}

export const SUSPENDED_MESSAGE = "This account has been suspended. Contact the studio if you think this is a mistake.";

export async function createSession(userId: string, role: string) {
  const id = randomBytes(18).toString("hex");
  const expiresAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
  await prisma.session.create({ data: { id, userId, expiresAt } });
  const token = await signToken({ sub: userId, sid: id, role });
  const jar = await cookies();
  jar.set(COOKIE, token, cookieOptions(expiresAt));
}

export async function clearSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) {
    try {
      const payload = await jwtRole(token);
      if (payload?.sid) {
        await prisma.session.updateMany({
          where: { id: String(payload.sid), revokedAt: null },
          data: { revokedAt: new Date() },
        });
      }
    } catch {
      /* The cookie is already unusable. */
    }
  }
  jar.delete(COOKIE);
}

export const getSession = cache(async (): Promise<SessionUser | null> => {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return null;
  try {
    const payload = await jwtRole(token);
    if (!payload) return null;
    const sid = payload.sid;
    if (!sid) return null;
    const session = await prisma.session.findUnique({
      where: { id: sid },
      select: {
        id: true,
        userId: true,
        expiresAt: true,
        revokedAt: true,
        user: {
          select: {
            id: true,
            email: true,
            name: true,
            role: true,
            phone: true,
            avatarUrl: true,
            emailVerifiedAt: true,
            suspendedAt: true,
          },
        },
      },
    });
    if (!session || session.revokedAt || session.expiresAt < new Date()) return null;
    if (session.userId !== payload.sub) return null;
    if (session.user.suspendedAt) return null;
    return {
      id: session.user.id,
      email: session.user.email,
      name: session.user.name,
      role: session.user.role,
      phone: session.user.phone,
      avatarUrl: session.user.avatarUrl ?? null,
      emailVerified: Boolean(session.user.emailVerifiedAt),
      sessionId: session.id,
    };
  } catch (error) {
    // Database unreachable must not look like a logged-out session.
    if (isDbConnectionError(error)) {
      throw toOfflineError(error) ?? new OfflineError();
    }
    return null;
  }
});

export async function requireUser() {
  try {
    const session = await getSession();
    if (!session) redirect("/login");
    return session;
  } catch (error) {
    if (isDbConnectionError(error)) throw toOfflineError(error) ?? new OfflineError();
    throw error;
  }
}

export async function requireAdmin() {
  try {
    const session = await getSession();
    if (!session || session.role !== "ADMIN") redirect("/admin/login");
    return session;
  } catch (error) {
    if (isDbConnectionError(error)) throw toOfflineError(error) ?? new OfflineError();
    throw error;
  }
}

export async function readGuestKey() {
  const jar = await cookies();
  return jar.get(GUEST)?.value ?? null;
}

export async function ensureGuestKey() {
  const jar = await cookies();
  const existing = jar.get(GUEST)?.value;
  if (existing) return existing;
  const key = randomBytes(16).toString("hex");
  jar.set(GUEST, key, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 180,
  });
  return key;
}
