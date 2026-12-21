type Entry<T> = { value: T; expiresAt: number };

const store: Map<string, Entry<unknown>> =
  (globalThis as { __sbCache?: Map<string, Entry<unknown>> }).__sbCache ??
  ((globalThis as { __sbCache?: Map<string, Entry<unknown>> }).__sbCache = new Map());

/** Short-lived in-memory TTL cache (works in both `next dev` and production). */
export async function cached<T>(key: string, ttlMs: number, loader: () => Promise<T>): Promise<T> {
  const now = Date.now();
  const hit = store.get(key) as Entry<T> | undefined;
  if (hit && hit.expiresAt > now) return hit.value;
  const value = await loader();
  store.set(key, { value, expiresAt: now + ttlMs });
  return value;
}

export function invalidateCache(prefix?: string) {
  if (!prefix) {
    store.clear();
    return;
  }
  for (const key of store.keys()) {
    if (key.startsWith(prefix)) store.delete(key);
  }
}

export function invalidatePromotionCaches() {
  invalidateCache("promo:");
  invalidateCache("catalog:");
  invalidateCache("engine:");
}
