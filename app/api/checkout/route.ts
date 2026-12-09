import { NextResponse } from "next/server";
import { getSession, readGuestKey } from "@/lib/auth";
import { placeOrder } from "@/lib/checkout";
import { rateLimit } from "@/lib/rate-limit";
import { cleanText, clientIp, jsonError, sameOrigin } from "@/lib/utils";
import { countries } from "@/lib/countries";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return jsonError("The request was rejected.", 403);
  const ip = clientIp(request.headers);
  if (!rateLimit(`checkout:${ip}`, 10, 10 * 60 * 1000).ok) return jsonError("Too many attempts. Try again later.", 429);
  const body = await request.json().catch(() => null);
  const address = body?.address || {};
  const country = String(address.country || "").toUpperCase();
  if (!countries.some(([code]) => code === country)) return jsonError("Choose a country.");
  const email = cleanText(String(body?.email || ""), 160).toLowerCase();
  const name = cleanText(String(body?.name || address.fullName || ""), 80);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || name.length < 2) return jsonError("Enter the name and email for this order.");
  if (!cleanText(String(address.line1 || ""), 160) || !cleanText(String(address.city || ""), 80)) {
    return jsonError("Enter the street and city.");
  }
  const session = await getSession();
  const guestKey = await readGuestKey();
  try {
    const order = await placeOrder({
      userId: session?.id || null,
      guestKey,
      email,
      customerName: name,
      phone: cleanText(String(body?.phone || ""), 40),
      shippingMethodId: String(body?.shippingMethodId || ""),
      customerNote: cleanText(String(body?.note || ""), 2000),
      idempotencyKey: cleanText(String(body?.idempotencyKey || ""), 80) || crypto.randomUUID(),
      address: {
        fullName: name,
        line1: cleanText(String(address.line1 || ""), 160),
        line2: cleanText(String(address.line2 || ""), 160),
        city: cleanText(String(address.city || ""), 80),
        region: cleanText(String(address.region || ""), 80),
        postal: cleanText(String(address.postal || ""), 24),
        country,
        phone: cleanText(String(body?.phone || ""), 40),
      },
    });
    return NextResponse.json({ reference: order.reference });
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "The order could not be placed.");
  }
}
