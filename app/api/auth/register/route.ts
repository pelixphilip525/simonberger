import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { createSession, hashPassword, readGuestKey } from "@/lib/auth";
import { mergeGuestCart } from "@/lib/checkout";
import { audit } from "@/lib/audit";
import { rateLimit } from "@/lib/rate-limit";
import { sendMail, siteUrl } from "@/lib/email";
import { cleanText, clientIp, jsonError, sameOrigin } from "@/lib/utils";
import { hashToken } from "@/lib/auth";
import { randomBytes } from "crypto";

function passwordError(password: string) {
  if (password.length < 10 || password.length > 200) return "Use a password of 10 to 200 characters.";
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) return "Include a letter and a number.";
  return null;
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return jsonError("The request was rejected.", 403);
  const ip = clientIp(request.headers);
  if (!rateLimit(`register:${ip}`, 8, 60 * 60 * 1000).ok) return jsonError("Too many attempts. Try again later.", 429);
  const body = await request.json().catch(() => null);
  const name = cleanText(String(body?.name || ""), 80);
  const email = cleanText(String(body?.email || ""), 160).toLowerCase();
  const password = String(body?.password || "");
  if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return jsonError("Enter your name and a valid email.");
  const problem = passwordError(password);
  if (problem) return jsonError(problem);
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return jsonError("An account with this email already exists.");
  const user = await prisma.user.create({
    data: { name, email, passwordHash: await hashPassword(password), role: "CUSTOMER" },
  });
  const token = randomBytes(24).toString("hex");
  await prisma.authToken.create({
    data: {
      userId: user.id,
      purpose: "VERIFY",
      tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24),
    },
  });
  await sendMail({
    to: email,
    subject: "Confirm your email",
    text: `Confirm your account:\n${siteUrl()}/verify-email?token=${token}\n\nThis link expires in 24 hours.`,
  }).catch(() => undefined);
  const guest = await readGuestKey();
  await createSession(user.id, user.role);
  if (guest) await mergeGuestCart(user.id, guest).catch(() => undefined);
  await audit({ actorId: user.id, action: "auth.register", entityType: "User", entityId: user.id, ip });
  return NextResponse.json({
    user: { id: user.id, email, name, role: user.role, phone: null, emailVerified: false },
    message: "Account created. A confirmation link has been sent, or saved for the studio mail outbox if email is not configured.",
  });
}
