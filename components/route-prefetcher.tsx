"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useUi } from "@/components/providers";

/** Frequently used public routes. Prefetched one at a time after the first paint. */
export const PRIMARY_PREFETCH_ROUTES = [
  "/",
  "/works",
  "/collections",
  "/commissions",
  "/process",
  "/about",
  "/contact",
] as const;

const ACCOUNT_PREFETCH_ROUTES = ["/wishlist", "/cart", "/account"] as const;
const prefetched = new Set<string>();

function connectionTooSlow() {
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  if (!connection) return false;
  if (connection.saveData) return true;
  return connection.effectiveType === "slow-2g" || connection.effectiveType === "2g";
}

function scheduleIdle(callback: () => void) {
  const idle = window.requestIdleCallback;
  if (typeof idle === "function") {
    const id = idle(() => callback(), { timeout: 1800 });
    return () => window.cancelIdleCallback(id);
  }
  const timer = window.setTimeout(callback, 900);
  return () => window.clearTimeout(timer);
}

async function prefetchSequentially(router: ReturnType<typeof useRouter>, hrefs: readonly string[]) {
  for (const href of hrefs) {
    if (prefetched.has(href)) continue;
    prefetched.add(href);
    try {
      router.prefetch(href);
    } catch {
      prefetched.delete(href);
    }
    await new Promise((resolve) => window.setTimeout(resolve, 180));
  }
}

/**
 * Warms the seven primary public routes after idle, without viewport-prefetching
 * every artwork card. Account routes are added only after a signed-in session.
 */
export function RoutePrefetcher() {
  const router = useRouter();
  const { user, sessionReady } = useUi();

  useEffect(() => {
    if (connectionTooSlow()) return;
    let cancelled = false;
    const cancelIdle = scheduleIdle(() => {
      if (cancelled) return;
      void prefetchSequentially(router, PRIMARY_PREFETCH_ROUTES);
    });
    return () => {
      cancelled = true;
      cancelIdle();
    };
  }, [router]);

  useEffect(() => {
    if (!sessionReady || !user || connectionTooSlow()) return;
    const routes = user.role === "ADMIN" ? ([...ACCOUNT_PREFETCH_ROUTES, "/admin"] as const) : ACCOUNT_PREFETCH_ROUTES;
    let cancelled = false;
    const cancelIdle = scheduleIdle(() => {
      if (cancelled) return;
      void prefetchSequentially(router, routes);
    });
    return () => {
      cancelled = true;
      cancelIdle();
    };
  }, [router, sessionReady, user]);

  return null;
}
