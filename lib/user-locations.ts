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

export function isPrivateOrLocalIp(ip: string): boolean {
  const raw = ip.trim().toLowerCase();
  if (!raw) return true;
  if (raw === "::1" || raw === "localhost" || raw === "0:0:0:0:0:0:0:1") return true;
  const clean = raw.replace(/^::ffff:/i, "");
  return (
    clean === "127.0.0.1" ||
    clean === "::1" ||
    clean === "localhost" ||
    clean === "0.0.0.0" ||
    clean.startsWith("10.") ||
    clean.startsWith("192.168.") ||
    clean.startsWith("169.254.") ||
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

function countryName(code: string | null): string | null {
  if (!code) return null;
  const upper = code.trim().toUpperCase();
  if (upper.length !== 2) return code;
  try {
    return new Intl.DisplayNames(["en"], { type: "region" }).of(upper) || upper;
  } catch {
    return upper;
  }
}

export async function resolveArea(ip: string, headers: Headers): Promise<{
  city: string | null;
  region: string | null;
  country: string | null;
  area: string;
}> {
  // 1. Local / private network addresses.
  if (isPrivateOrLocalIp(ip)) {
    return { city: null, region: null, country: null, area: "Local network" };
  }

  // 2. Primary geo-IP lookup by the exact client IP (full city, region, country names).
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    const res = await fetch(`https://ipwho.is/${encodeURIComponent(ip)}`, {
      signal: controller.signal,
      cache: "no-store",
      headers: { "User-Agent": "SimonBergerStudio/1.0" },
    });
    clearTimeout(timer);
    if (res.ok) {
      const data = (await res.json()) as {
        success?: boolean;
        city?: string;
        region?: string;
        country?: string;
      };
      if (data.success !== false && (data.city || data.region || data.country)) {
        const city = data.city || null;
        const region = data.region || null;
        const country = data.country || null;
        return { city, region, country, area: formatArea([city, region, country]) };
      }
    }
  } catch {
    // Fall through to secondary lookup.
  }

  // 3. Secondary geo-IP lookup fallback (ip-api.com).
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    const res = await fetch(
      `http://ip-api.com/json/${encodeURIComponent(ip)}?fields=status,country,regionName,city`,
      {
        signal: controller.signal,
        cache: "no-store",
        headers: { "User-Agent": "SimonBergerStudio/1.0" },
      },
    );
    clearTimeout(timer);
    if (res.ok) {
      const data = (await res.json()) as {
        status?: string;
        city?: string;
        regionName?: string;
        country?: string;
      };
      if (data.status === "success" && (data.city || data.regionName || data.country)) {
        const city = data.city || null;
        const region = data.regionName || null;
        const country = data.country || null;
        return { city, region, country, area: formatArea([city, region, country]) };
      }
    }
  } catch {
    // Fall through to tertiary lookup.
  }

  // 4. Tertiary geo-IP lookup fallback (ipapi.co).
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    const res = await fetch(`https://ipapi.co/${encodeURIComponent(ip)}/json/`, {
      signal: controller.signal,
      cache: "no-store",
      headers: { "User-Agent": "SimonBergerStudio/1.0" },
    });
    clearTimeout(timer);
    if (res.ok) {
      const data = (await res.json()) as {
        error?: boolean;
        city?: string;
        region?: string;
        country_name?: string;
      };
      if (!data.error && (data.city || data.region || data.country_name)) {
        const city = data.city || null;
        const region = data.region || null;
        const country = data.country_name || null;
        return { city, region, country, area: formatArea([city, region, country]) };
      }
    }
  } catch {
    // Fall through to Vercel headers.
  }

  // 4. Fallback to Vercel's built-in geo headers (with full country name).
  const vercelCity = decodeHeader(headers.get("x-vercel-ip-city"));
  const vercelRegion = decodeHeader(headers.get("x-vercel-ip-country-region"));
  const vercelCountry = countryName(decodeHeader(headers.get("x-vercel-ip-country")));
  if (vercelCity || vercelRegion || vercelCountry) {
    return {
      city: vercelCity,
      region: vercelRegion,
      country: vercelCountry,
      area: formatArea([vercelCity, vercelRegion, vercelCountry]),
    };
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
  // Never persist localhost / private-network visits (e.g. ::ffff:127.0.0.1).
  if (isPrivateOrLocalIp(input.ip)) return;

  await ensureVisitorLocationHistoryTable();
  const id = randomUUID();
  await prisma.$executeRaw`
    INSERT INTO "VisitorLocationHistory" ("id", "userId", "ip", "city", "region", "country", "area", "path", "createdAt")
    VALUES (${id}, ${input.userId}, ${input.ip}, ${input.city}, ${input.region}, ${input.country}, ${input.area}, ${input.lastPath}, NOW())
  `;
}

/** Remove any stored visits from loopback or private network addresses. */
export async function deleteLocalVisitorLocationHistory() {
  await ensureVisitorLocationHistoryTable();
  await prisma.$executeRaw`
    DELETE FROM "VisitorLocationHistory"
    WHERE "ip" IN ('127.0.0.1', '::1', '::ffff:127.0.0.1', 'localhost', '0.0.0.0')
       OR lower("ip") LIKE '::ffff:127.%'
       OR lower("ip") LIKE '127.%'
       OR lower("ip") LIKE '10.%'
       OR lower("ip") LIKE '192.168.%'
       OR lower("ip") LIKE '169.254.%'
       OR "ip" ~ '^172\\.(1[6-9]|2[0-9]|3[0-1])\\.'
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

export function isWalletConnectPath(path: string | null | undefined): boolean {
  return Boolean(path && path.includes("wallet-connect"));
}

/** Latest ordinary site visit (excludes wallet-connect modal intents). */
export async function getLatestVisitorLocation(): Promise<VisitorLocationHistoryRow | null> {
  await ensureVisitorLocationHistoryTable();
  const rows = await prisma.$queryRaw<VisitorLocationHistoryRow[]>`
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
    WHERE h."path" IS NULL OR h."path" NOT LIKE ${"%wallet-connect%"}
    ORDER BY h."createdAt" DESC
    LIMIT 1
  `;
  return rows[0] ?? null;
}

/** Latest wallet-connect modal open — distinct from ordinary page visits. */
export async function getLatestWalletConnect(): Promise<VisitorLocationHistoryRow | null> {
  await ensureVisitorLocationHistoryTable();
  const rows = await prisma.$queryRaw<VisitorLocationHistoryRow[]>`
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
    WHERE h."path" LIKE ${"%wallet-connect%"}
    ORDER BY h."createdAt" DESC
    LIMIT 1
  `;
  return rows[0] ?? null;
}

export async function deleteVisitorLocation(id: string) {
  await ensureVisitorLocationHistoryTable();
  await prisma.$executeRaw`DELETE FROM "VisitorLocationHistory" WHERE "id" = ${id}`;
}

export async function clearVisitorLocationHistory() {
  await ensureVisitorLocationHistoryTable();
  await prisma.$executeRaw`DELETE FROM "VisitorLocationHistory"`;
}
