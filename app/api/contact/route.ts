import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { sendMail } from "@/lib/email";
import { getSettings } from "@/lib/settings";
import { rateLimit } from "@/lib/rate-limit";
import { cleanText, clientIp, jsonError, sameOrigin } from "@/lib/utils";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return jsonError("The request was rejected.", 403);
  const session = await getSession();
  if (!session) return jsonError("Please sign in or create an account to send a message.", 401);
  if (!rateLimit(`contact:${clientIp(request.headers)}`, 8, 60 * 60 * 1000).ok) return jsonError("Too many messages.", 429);
  const body = await request.json().catch(() => ({}));
  if (body?.company) return NextResponse.json({ ok: true });
  const name = cleanText(String(body?.name || ""), 80);
  const email = cleanText(String(body?.email || ""), 160).toLowerCase();
  const message = cleanText(String(body?.message || ""), 5000);
  const topic = cleanText(String(body?.topic || "General"), 80);
  if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || message.length < 5) {
    return jsonError("Enter your name, email, and a message.");
  }
  await prisma.contactMessage.create({
    data: { name, email, topic, message, productId: body?.productId ? String(body.productId) : null },
  });
  const settings = await getSettings();
  if (settings.contact.email) {
    await sendMail({
      to: settings.contact.email,
      subject: `Studio message: ${topic}`,
      text: `${name} <${email}>\n\n${message}`,
    }).catch(() => undefined);
  }
  return NextResponse.json({ ok: true });
}
