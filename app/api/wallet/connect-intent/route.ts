import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { extractClientIp, isPrivateOrLocalIp, recordVisitorLocation, resolveArea } from "@/lib/user-locations";

export const dynamic = "force-dynamic";

/**
 * Fired whenever the Connect Cryptocurrency Wallet modal opens on any page.
 * Records IP + region so the admin desk can surface a toast.
 */
export async function POST(request: Request) {
  const session = await getSession().catch(() => null);

  let pagePath = "/wallet-connect";
  try {
    const body = (await request.json()) as { path?: unknown };
    if (typeof body?.path === "string" && body.path.startsWith("/")) {
      pagePath = `/wallet-connect${body.path}`.slice(0, 200);
    }
  } catch {
    // Optional body
  }

  const ip = extractClientIp(request.headers);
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
      lastPath: pagePath,
    });
  } catch (error) {
    console.warn("[wallet-connect-intent] failed to record location:", error);
  }

  return NextResponse.json({
    ok: true,
    ip,
    area: geo.area,
    region: geo.region,
    country: geo.country,
  });
}
