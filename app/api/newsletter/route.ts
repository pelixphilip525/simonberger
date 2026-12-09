import { NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { prisma } from "@/lib/db";
import { sendMail, siteUrl } from "@/lib/email";
import { rateLimit } from "@/lib/rate-limit";
import { cleanText, clientIp, jsonError, sameOrigin } from "@/lib/utils";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return jsonError("The request was rejected.", 403);
  if (!rateLimit(`news:${clientIp(request.headers)}`, 8, 60 * 60 * 1000).ok) return jsonError("Too many attempts.", 429);
  const body = await request.json().catch(() => ({}));
  if (body?.company) return NextResponse.json({ message: "You are on the list." });
  const email = cleanText(String(body?.email || ""), 160).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return jsonError("Enter a valid email.");
  const existing = await prisma.newsletterSubscriber.findUnique({ where: { email } });
  if (existing?.active) return jsonError("This email is already registered.");
  const unsubToken = existing?.unsubToken || randomBytes(18).toString("hex");
  await prisma.newsletterSubscriber.upsert({
    where: { email },
    create: { email, unsubToken },
    update: { active: true },
  });
  await sendMail({
    to: email,
    subject: "You are on the list",
    text: `You will hear about new works, exhibitions, and commission openings.\n\nUnsubscribe: ${siteUrl()}/api/newsletter/unsubscribe?token=${unsubToken}`,
  }).catch(() => undefined);
  return NextResponse.json({ message: "You are on the list." });
}
