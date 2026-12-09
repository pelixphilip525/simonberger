import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { requestAcquisition } from "@/lib/checkout";
import { rateLimit } from "@/lib/rate-limit";
import { cleanText, clientIp, jsonError, sameOrigin } from "@/lib/utils";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return jsonError("The request was rejected.", 403);
  if (!rateLimit(`acquire:${clientIp(request.headers)}`, 10, 60 * 60 * 1000).ok) return jsonError("Too many requests.", 429);
  const body = await request.json().catch(() => ({}));
  const session = await getSession();
  if (!session) return jsonError("Please sign in or create an account to request an acquisition.", 401);
  try {
    const order = await requestAcquisition({
      productId: String(body?.productId || ""),
      userId: session?.id || null,
      name: cleanText(String(body?.name || ""), 80),
      email: cleanText(String(body?.email || ""), 160).toLowerCase(),
      phone: cleanText(String(body?.phone || ""), 40),
      note: cleanText(String(body?.note || ""), 2000),
      country: cleanText(String(body?.country || ""), 8),
    });
    return NextResponse.json({ reference: order.reference });
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "The request could not be sent.");
  }
}
