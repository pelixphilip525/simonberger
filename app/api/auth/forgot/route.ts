import { NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { prisma } from "@/lib/db";
import { hashToken } from "@/lib/auth";
import { sendMail, siteUrl } from "@/lib/email";
import { rateLimit } from "@/lib/rate-limit";
import { cleanText, clientIp, jsonError, sameOrigin } from "@/lib/utils";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return jsonError("The request was rejected.", 403);
  const ip = clientIp(request.headers);
  if (!rateLimit(`forgot:${ip}`, 6, 60 * 60 * 1000).ok) return jsonError("Too many attempts. Try again later.", 429);
  const body = await request.json().catch(() => null);
  const email = cleanText(String(body?.email || ""), 160).toLowerCase();
  const user = await prisma.user.findUnique({ where: { email } });
  if (user) {
    const token = randomBytes(24).toString("hex");
    await prisma.authToken.create({
      data: {
        userId: user.id,
        purpose: "RESET",
        tokenHash: hashToken(token),
        expiresAt: new Date(Date.now() + 1000 * 60 * 60),
      },
    });
    await sendMail({
      to: email,
      subject: "Reset your password",
      text: `Reset your password:\n${siteUrl()}/reset-password?token=${token}\n\nThis link expires in one hour.`,
    }).catch(() => undefined);
  }
  return NextResponse.json({ message: "If an account exists for that email, a reset link has been sent." });
}
