import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

/**
 * Vercel isolates must keep a tiny pool against the Supabase transaction pooler.
 * Local `next build` still prerenders many pages in one process, and a pool of 1
 * queues those queries until Prisma's 30s timeout (P2024). A small local build
 * pool plus a longer wait is enough for the remote Singapore database.
 * Local `next start` / `next dev` keep the URL pool size.
 */
function datasourceUrl() {
  const raw = process.env.DATABASE_URL;
  if (!raw) return undefined;
  try {
    const url = new URL(raw);
    const serverless = Boolean(process.env.VERCEL);
    const building = process.env.NEXT_PHASE === "phase-production-build";
    if (serverless) {
      url.searchParams.set("connection_limit", "1");
    } else if (building) {
      url.searchParams.set("connection_limit", "3");
      url.searchParams.set("pool_timeout", "60");
    }
    return url.toString();
  } catch {
    return raw;
  }
}

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
    datasources: datasourceUrl() ? { db: { url: datasourceUrl() } } : undefined,
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
if (process.env.VERCEL) globalForPrisma.prisma = prisma;
