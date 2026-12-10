import { randomUUID } from "crypto";
import { prisma } from "@/lib/db";

export type VisitorLocationHistoryRow = {
  id: string;
  userId: string | null;
  name: string | null;
  email: string | null;
  role: string | null;
  ip: string;
  city: string | null;
  region: string | null;
  country: string | null;
  area: string;
  path: string | null;
  createdAt: Date;
};

let ensured = false;

export async function ensureVisitorLocationHistoryTable() {
  if (ensured) return;
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "VisitorLocationHistory" (
      "id" TEXT PRIMARY KEY,
      "userId" TEXT,
      "ip" TEXT NOT NULL,
      "city" TEXT,
      "region" TEXT,
      "country" TEXT,
      "area" TEXT NOT NULL,
      "path" TEXT,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);
  await prisma.$executeRawUnsafe(`
    CREATE INDEX IF NOT EXISTS "VisitorLocationHistory_createdAt_idx"
    ON "VisitorLocationHistory" ("createdAt" DESC)
  `);
  ensured = true;
}

export function extractClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = headers.get("x-real-ip")?.trim() || headers.get("cf-connecting-ip")?.trim();
  if (realIp) return realIp;
  return "127.0.0.1";
}

function isPrivateOrLocalIp(ip: string): boolean {
  const clean = ip.replace(/^::ffff:/i, "");
  return (
    clean === "127.0.0.1" ||
    clean === "::1" ||
    clean === "localhost" ||
    clean.startsWith("10.") ||
    clean.startsWith("192.168.") ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(clean)
  );
}

function formatArea(parts: (string | null | undefined)[]): string {
  const cleaned = parts.map((p) => p?.trim()).filter((p): p is string => Boolean(p));
  return cleaned.length > 0 ? cleaned.join(", ") : "Unknown";
}

function decodeHeader(value: string | null): string | null {
  if (!value) return null;
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export async function resolveArea(ip: string, headers: Headers): Promise<{
  city: string | null;
  region: string | null;
  country: string | null;
  area: string;
}> {
  // 1. Prefer Vercel's built-in geo headers when deployed on Vercel (zero latency).
  const vercelCity = decodeHeader(headers.get("x-vercel-ip-city"));
  const vercelRegion = decodeHeader(headers.get("x-vercel-ip-country-region"));
  const vercelCountry = decodeHeader(headers.get("x-vercel-ip-country"));
  if (vercelCity || vercelRegion || vercelCountry) {
    return {
      city: vercelCity,
      region: vercelRegion,
      country: vercelCountry,
      area: formatArea([vercelCity, vercelRegion, vercelCountry]),
    };
  }

  // 2. Local / private network addresses.
  if (isPrivateOrLocalIp(ip)) {
    return { city: null, region: null, country: null, area: "Local network" };
  }

  // 3. Fallback geo-IP lookup for non-Vercel public IPs.
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);
    const res = await fetch(`https://ipwho.is/${encodeURIComponent(ip)}`, {
      signal: controller.signal,
      cache: "no-store",
    });
    clearTimeout(timer);
    if (res.ok) {
      const data = (await res.json()) as {
        success?: boolean;
        city?: string;
        region?: string;
        country?: string;
      };
      if (data.success !== false) {
        const city = data.city || null;
        const region = data.region || null;
        const country = data.country || null;
        return { city, region, country, area: formatArea([city, region, country]) };
      }
    }
  } catch {
    // Ignore geo lookup failures and store IP with "Unknown" area.
  }

  return { city: null, region: null, country: null, area: "Unknown" };
}

export async function recordVisitorLocation(input: {
  userId: string | null;
  ip: string;
  city: string | null;
  region: string | null;
  country: string | null;
  area: string;
  lastPath: string | null;
}) {
  await ensureVisitorLocationHistoryTable();
  const id = randomUUID();
  await prisma.$executeRaw`
    INSERT INTO "VisitorLocationHistory" ("id", "userId", "ip", "city", "region", "country", "area", "path", "createdAt")
    VALUES (${id}, ${input.userId}, ${input.ip}, ${input.city}, ${input.region}, ${input.country}, ${input.area}, ${input.lastPath}, NOW())
  `;
}

export async function listVisitorLocationHistory(limit = 200): Promise<VisitorLocationHistoryRow[]> {
  await ensureVisitorLocationHistoryTable();
  return prisma.$queryRaw<VisitorLocationHistoryRow[]>`
    SELECT
      h."id",
      h."userId",
      u."name",
      u."email",
      u."role",
      h."ip",
      h."city",
      h."region",
      h."country",
      h."area",
      h."path",
      h."createdAt"
    FROM "VisitorLocationHistory" h
    LEFT JOIN "User" u ON u."id" = h."userId"
    ORDER BY h."createdAt" DESC
    LIMIT ${limit}
  `;
}
