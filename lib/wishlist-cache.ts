import type { Card } from "@/lib/catalog";

const PREFIX = "sb_wishlist_view:";
const MAX_AGE_MS = 5 * 60 * 1000;

export type WishlistSnapshot = {
  userId: string;
  ids: string[];
  products: Card[];
  savedAt: number;
};

function storageKey(userId: string) {
  return `${PREFIX}${userId}`;
}

export function readWishlistSnapshot(userId: string): WishlistSnapshot | null {
  if (typeof window === "undefined" || !userId) return null;
  try {
    const raw = window.sessionStorage.getItem(storageKey(userId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as WishlistSnapshot;
    if (parsed.userId !== userId || !Array.isArray(parsed.ids) || !Array.isArray(parsed.products)) return null;
    if (Date.now() - parsed.savedAt > MAX_AGE_MS) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function writeWishlistSnapshot(userId: string, ids: string[], products: Card[]) {
  if (typeof window === "undefined" || !userId) return;
  try {
    const snapshot: WishlistSnapshot = { userId, ids, products, savedAt: Date.now() };
    window.sessionStorage.setItem(storageKey(userId), JSON.stringify(snapshot));
  } catch {
    // Private mode or quota limits should not break wishlist rendering.
  }
}

export function clearWishlistSnapshot(userId?: string | null) {
  if (typeof window === "undefined") return;
  try {
    if (userId) {
      window.sessionStorage.removeItem(storageKey(userId));
      return;
    }
    const keys: string[] = [];
    for (let index = 0; index < window.sessionStorage.length; index += 1) {
      const key = window.sessionStorage.key(index);
      if (key?.startsWith(PREFIX)) keys.push(key);
    }
    for (const key of keys) window.sessionStorage.removeItem(key);
  } catch {
    // Ignore storage access failures.
  }
}
