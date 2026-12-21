import { revalidateTag, unstable_cache } from "next/cache";

type Entry<T> = { value: T; expiresAt: number };

const store: Map<string, Entry<unknown>> =
  (globalThis as { __sbCache?: Map<string, Entry<unknown>> }).__sbCache ??
  ((globalThis as { __sbCache?: Map<string, Entry<unknown>> }).__sbCache = new Map());

const ISO_DATE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/;

export const CACHE_TAGS = {
  catalog: "catalog",
  settings: "settings",
  promotions: "promotions",
  announcement: "announcement",
} as const;

function tagsForKey(key: string): string[] {
  if (key.startsWith("catalog:")) return [CACHE_TAGS.catalog];
  if (key.startsWith("settings:")) return [CACHE_TAGS.settings];
  if (key.startsWith("promo:announcement")) return [CACHE_TAGS.announcement, CACHE_TAGS.promotions];
  if (key.startsWith("promo:") || key.startsWith("engine:")) return [CACHE_TAGS.promotions];
  return [key.split(":")[0] || "app"];
}

/** Restore Date objects after Next.js serializes unstable_cache payloads as JSON. */
function reviveDates<T>(value: T): T {
  if (typeof value === "string" && ISO_DATE.test(value)) return new Date(value) as T;
  if (Array.isArray(value)) return value.map((item) => reviveDates(item)) as T;
  if (value && typeof value === "object") {
    const next: Record<string, unknown> = {};
    for (const [key, nested] of Object.entries(value as Record<string, unknown>)) {
      next[key] = reviveDates(nested);
    }
    return next as T;
  }
  return value;
}

/**
 * Shared TTL cache: process memory for warm instances, plus Next.js Data Cache
 * so Vercel isolates can reuse public reads. Loaders must not read cookies,
 * headers, or other request-specific state.
 */
export async function cached<T>(key: string, ttlMs: number, loader: () => Promise<T>): Promise<T> {
  const now = Date.now();
  const hit = store.get(key) as Entry<T> | undefined;
  if (hit && hit.expiresAt > now) return hit.value;

  const revalidate = Math.max(1, Math.round(ttlMs / 1000));
  const value = reviveDates(
    await unstable_cache(loader, ["sb", key], {
      revalidate,
      tags: tagsForKey(key),
    })(),
  );
  store.set(key, { value, expiresAt: now + ttlMs });
  return value;
}

function revalidateTagsForPrefix(prefix?: string) {
  try {
    if (!prefix) {
      revalidateTag(CACHE_TAGS.catalog);
      revalidateTag(CACHE_TAGS.settings);
      revalidateTag(CACHE_TAGS.promotions);
      revalidateTag(CACHE_TAGS.announcement);
      return;
    }
    for (const tag of tagsForKey(prefix.endsWith(":") ? `${prefix}x` : prefix)) {
      revalidateTag(tag);
    }
  } catch {
    /* revalidateTag is unavailable outside a Next.js request/action. */
  }
}

export function invalidateCache(prefix?: string) {
  if (!prefix) {
    store.clear();
    revalidateTagsForPrefix();
    return;
  }
  for (const key of store.keys()) {
    if (key.startsWith(prefix)) store.delete(key);
  }
  revalidateTagsForPrefix(prefix);
}

export function invalidatePromotionCaches() {
  invalidateCache("promo:");
  invalidateCache("catalog:");
  invalidateCache("engine:");
}

export function invalidateCatalogCaches() {
  invalidateCache("catalog:");
}

export function invalidateSettingsCaches() {
  invalidateCache("settings:");
}
