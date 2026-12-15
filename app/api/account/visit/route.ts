import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { sweepAbandonedCartsNow } from "@/lib/abandoned-carts";
import { extractClientIp, isPrivateOrLocalIp, recordVisitorLocation, resolveArea } from "@/lib/user-locations";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const session = await getSession().catch(() => null);

  let lastPath: string | null = null;
  try {
    const body = (await request.json()) as { path?: unknown };
    if (typeof body?.path === "string" && body.path.startsWith("/")) {
      lastPath = body.path.slice(0, 200);
    }
  } catch {
    // Optional body
  }

  await sweepAbandonedCartsNow().catch(() => undefined);

  const ip = extractClientIp(request.headers);
  // Do not store or look up visits from this machine / private networks.
  if (isPrivateOrLocalIp(ip)) {
    return NextResponse.json({ ok: true, skipped: "local" });
  }

  const geo = await resolveArea(ip, request.headers);

  try {
    await recordVisitorLocation({
      userId: session?.id ?? null,
      ip,
      city: geo.city,
      region: geo.region,
      country: geo.country,
      area: geo.area,
      lastPath,
    });
  } catch (error) {
    console.warn("[visit] failed to record visitor location:", error);
  }

  return NextResponse.json({ ok: true });
}
