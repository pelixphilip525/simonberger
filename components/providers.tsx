"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { api, type PublicUser } from "@/lib/client";
import type { Card } from "@/lib/catalog";
import { clearWishlistSnapshot } from "@/lib/wishlist-cache";

export type ModalState =
  | { name: "none" }
  | { name: "login" }
  | { name: "register" }
  | { name: "forgot" }
  | { name: "search" }
  | { name: "newsletter" }
  | { name: "buy"; productId: string; title: string; priceCents: number }
  | { name: "quickview"; slug: string }
  | {
      name: "preview";
      src: string;
      alt: string;
      title: string;
      category?: string;
      material?: string | null;
      priceCents?: number | null;
      purchasable?: boolean;
      availability?: string;
    }
  | { name: "remove"; itemId: string; title: string }
  | { name: "cancel-order"; reference: string }
  | { name: "cancel-commission"; id: string; reference: string };

export type NoticeTone = "normal" | "warning" | "error";

export type CartLine = {
  id: string;
  quantity: number;
  product: Card;
};

export type CartStatus = "loading" | "ready" | "error";

export type ProductCallMark = {
  id: string;
  preferredDate: string;
  preferredTime: string;
  status: string;
  /** True when the reserved slot falls on today's calendar date. */
  dueToday: boolean;
};

type UiValue = {
  user: PublicUser | null;
  sessionReady: boolean;
  setUser: (user: PublicUser | null) => void;
  modal: ModalState;
  open: (modal: ModalState) => void;
  close: () => void;
  cartItems: CartLine[];
  cartCount: number;
  inCart: (productId: string) => boolean;
  balanceCents: number;
  refreshBalance: () => Promise<void>;
  cartStatus: CartStatus;
  cartError: string | null;
  refreshCart: () => Promise<void>;
  removeFromCart: (itemId: string) => Promise<void>;
  updateCartQuantity: (itemId: string, quantity: number) => Promise<void>;
  wishes: string[];
  wishesReady: boolean;
  wished: (id: string) => boolean;
  toggleWish: (id: string) => Promise<void>;
  addToCart: (productId: string) => Promise<void>;
  /** Open call reservation for a product, if the signed-in collector has one. */
  callForProduct: (productId: string) => ProductCallMark | null;
  refreshCalls: () => Promise<void>;
  requireAuth: (actionLabel?: string) => boolean;
  notice: string | null;
  setNotice: (value: string | null, tone?: NoticeTone) => void;
};

function localTodayYmd() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

const UiContext = createContext<UiValue | null>(null);
const WISH_KEY = "sb_wishlist";

export function Providers({ user: initialUser, children }: { user: PublicUser | null; children: React.ReactNode }) {
  const [user, setUser] = useState(initialUser);
  const [sessionReady, setSessionReady] = useState(Boolean(initialUser));
  const [modal, setModal] = useState<ModalState>({ name: "none" });
  const [cartItems, setCartItems] = useState<CartLine[]>([]);
  const [balanceCents, setBalanceCents] = useState<number>(0);
  const [cartStatus, setCartStatus] = useState<CartStatus>("loading");
  const [cartError, setCartError] = useState<string | null>(null);
  const cartCount = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.quantity, 0),
    [cartItems],
  );
  const [wishes, setWishes] = useState<string[]>([]);
  const [wishesReady, setWishesReady] = useState(false);
  const wishesRef = useRef<string[]>([]);
  const wishInflight = useRef(new Map<string, Promise<void>>());
  const wishEpoch = useRef(0);
  wishesRef.current = wishes;
  const [productCalls, setProductCalls] = useState<Record<string, ProductCallMark>>({});
  const [notice, setNoticeState] = useState<string | null>(null);
  const [noticeTone, setNoticeTone] = useState<NoticeTone>("normal");
  const [noticeKey, setNoticeKey] = useState(0);
  const [noticePaused, setNoticePaused] = useState(false);
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const noticeRemaining = useRef(2000);
  const noticeStartedAt = useRef(0);

  const clearNoticeTimer = useCallback(() => {
    if (noticeTimer.current) {
      clearTimeout(noticeTimer.current);
      noticeTimer.current = null;
    }
  }, []);

  const setNotice = useCallback(
    (value: string | null, tone: NoticeTone = "normal") => {
      clearNoticeTimer();
      setNoticePaused(false);
      setNoticeState(value);
      if (value) {
        setNoticeTone(tone);
        noticeRemaining.current = 2000;
        noticeStartedAt.current = Date.now();
        setNoticeKey((key) => key + 1);
        noticeTimer.current = setTimeout(() => {
          setNoticeState(null);
          noticeTimer.current = null;
        }, 2000);
      }
    },
    [clearNoticeTimer],
  );

  const pauseNotice = useCallback(() => {
    if (!noticeTimer.current) return;
    clearNoticeTimer();
    const elapsed = Date.now() - noticeStartedAt.current;
    noticeRemaining.current = Math.max(0, noticeRemaining.current - elapsed);
    setNoticePaused(true);
  }, [clearNoticeTimer]);

  const resumeNotice = useCallback(() => {
    if (!notice || noticeRemaining.current <= 0) {
      setNoticeState(null);
      return;
    }
    setNoticePaused(false);
    noticeStartedAt.current = Date.now();
    noticeTimer.current = setTimeout(() => {
      setNoticeState(null);
      noticeTimer.current = null;
    }, noticeRemaining.current);
  }, [notice]);

  useEffect(() => () => clearNoticeTimer(), [clearNoticeTimer]);

  const refreshCart = useCallback(async () => {
    try {
      const data = await api<{ items: CartLine[]; count: number }>("/api/cart");
      setCartItems(Array.isArray(data.items) ? data.items : []);
      setCartStatus("ready");
      setCartError(null);
    } catch (reason) {
      setCartStatus("error");
      setCartError(reason instanceof Error ? reason.message : "Your shopping bag could not be loaded.");
      throw reason;
    }
  }, []);

  const removeFromCart = useCallback(
    async (itemId: string) => {
      let previous: CartLine[] = [];
      setCartItems((current) => {
        previous = current;
        return current.filter((item) => item.id !== itemId);
      });
      try {
        await api(`/api/cart/${itemId}`, { method: "DELETE" });
      } catch (reason) {
        setCartItems(previous);
        throw reason;
      }
      setNotice("Artwork removed from your shopping bag.", "normal");
      void refreshCart().catch(() => undefined);
    },
    [refreshCart, setNotice],
  );

  const updateCartQuantity = useCallback(
    async (itemId: string, quantity: number) => {
      let previous: CartLine[] = [];
      setCartItems((current) => {
        previous = current;
        return current.map((item) => (item.id === itemId ? { ...item, quantity } : item));
      });
      try {
        await api(`/api/cart/${itemId}`, {
          method: "PATCH",
          body: JSON.stringify({ quantity }),
        });
      } catch (reason) {
        setCartItems(previous);
        throw reason;
      }
      void refreshCart().catch(() => undefined);
    },
    [refreshCart],
  );

  useEffect(() => {
    setUser(initialUser);
    if (initialUser) setSessionReady(true);
  }, [initialUser]);

  useEffect(() => {
    if (initialUser) return;
    let cancelled = false;
    api<{ user: PublicUser | null }>("/api/auth/session")
      .then((data) => {
        if (!cancelled) setUser(data.user);
      })
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) setSessionReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, [initialUser]);

  useEffect(() => {
    if (!sessionReady) return;
    const stored = window.localStorage.getItem(WISH_KEY);
    const local = stored ? (JSON.parse(stored) as string[]) : [];
    const epoch = ++wishEpoch.current;
    setWishesReady(false);
    if (user) {
      api<{ ids: string[] }>("/api/wishlist")
        .then(async (data) => {
          if (epoch !== wishEpoch.current) return;
          if (local.length) {
            const merged = await api<{ ids: string[] }>("/api/wishlist", {
              method: "POST",
              body: JSON.stringify({ ids: local, merge: true }),
            });
            if (epoch !== wishEpoch.current) return;
            setWishes(merged.ids);
            window.localStorage.removeItem(WISH_KEY);
          } else {
            setWishes(data.ids);
          }
        })
        .catch(() => {
          if (epoch === wishEpoch.current) setWishes(local);
        })
        .finally(() => {
          if (epoch === wishEpoch.current) setWishesReady(true);
        });
    } else {
      setWishes(local);
      setWishesReady(true);
      if (!user) clearWishlistSnapshot();
    }
    refreshCart().catch(() => undefined);
  }, [user, refreshCart, sessionReady]);

  const refreshBalance = useCallback(async () => {
    if (!user) {
      setBalanceCents(0);
      return;
    }
    try {
      const data = await api<{ balanceCents: number }>("/api/account/balance?lite=1");
      setBalanceCents(typeof data.balanceCents === "number" ? data.balanceCents : 0);
    } catch {
      // Keep previous balance on transient failure
    }
  }, [user]);

  useEffect(() => {
    refreshBalance().catch(() => undefined);
  }, [user, refreshBalance]);

  const refreshCalls = useCallback(async () => {
    if (!user) {
      setProductCalls({});
      return;
    }
    try {
      const data = await api<{
        calls: {
          id: string;
          productId: string | null;
          preferredDate: string;
          preferredTime: string;
          status: string;
        }[];
      }>("/api/calls");
      const today = localTodayYmd();
      const next: Record<string, ProductCallMark> = {};
      for (const call of data.calls || []) {
        if (!call.productId) continue;
        if (call.status !== "REQUESTED" && call.status !== "CONFIRMED") continue;
        const mark: ProductCallMark = {
          id: call.id,
          preferredDate: call.preferredDate,
          preferredTime: call.preferredTime,
          status: call.status,
          dueToday: call.preferredDate === today,
        };
        const existing = next[call.productId];
        // Prefer a due-today slot; otherwise keep the soonest date already stored.
        if (!existing || (mark.dueToday && !existing.dueToday) || mark.preferredDate < existing.preferredDate) {
          next[call.productId] = mark;
        }
      }
      setProductCalls(next);
    } catch {
      // Keep prior marks on transient failure
    }
  }, [user]);

  useEffect(() => {
    refreshCalls().catch(() => undefined);
  }, [user, refreshCalls]);

  const value = useMemo<UiValue>(() => {
    const requireAuth = (actionLabel?: string) => {
      if (user) return true;
      setNotice(
        `Please sign in or create an account to ${actionLabel || "continue"}.`,
        "warning",
      );
      setModal({ name: "login" });
      return false;
    };

    return {
      user,
      sessionReady,
      setUser,
      modal,
      open: setModal,
      close: () => setModal({ name: "none" }),
      cartItems,
      cartCount,
      inCart: (id) => cartItems.some((item) => item.product.id === id),
      balanceCents,
      refreshBalance,
      cartStatus,
      cartError,
      refreshCart,
      removeFromCart,
      updateCartQuantity,
      wishes,
      wishesReady,
      notice,
      setNotice,
      requireAuth,
      wished: (id) => wishes.includes(id),
      callForProduct: (productId) => productCalls[productId] || null,
      refreshCalls,
      toggleWish: async (id) => {
        if (!requireAuth("save favorites")) return;
        const pending = wishInflight.current.get(id);
        if (pending) return pending;
        const previous = wishesRef.current;
        const removing = previous.includes(id);
        const next = removing ? previous.filter((item) => item !== id) : [...previous, id];
        wishesRef.current = next;
        setWishes(next);
        const task = api<{ ids: string[] }>("/api/wishlist", {
          method: "POST",
          body: JSON.stringify({ productId: id, intent: removing ? "remove" : "add" }),
        })
          .then((data) => {
            setWishes(data.ids);
            setNotice(removing ? "Removed from favorites." : "Added to favorites.", "normal");
          })
          .catch((error) => {
            wishesRef.current = previous;
            setWishes(previous);
            setNotice("Unable to update your wishlist. Please try again.", "error");
            throw error;
          })
          .finally(() => {
            wishInflight.current.delete(id);
          });
        wishInflight.current.set(id, task);
        return task;
      },
      addToCart: async (productId) => {
        if (!requireAuth("add items to your shopping bag")) return;
        await api("/api/cart", { method: "POST", body: JSON.stringify({ productId, quantity: 1 }) });
        setNotice("Added to your shopping bag.", "normal");
        void refreshCart().catch(() => undefined);
      },
    };
  }, [
    user,
    sessionReady,
    modal,
    cartItems,
    cartCount,
    balanceCents,
    refreshBalance,
    cartStatus,
    cartError,
    refreshCart,
    removeFromCart,
    updateCartQuantity,
    wishes,
    wishesReady,
    productCalls,
    refreshCalls,
    notice,
    setNotice,
  ]);

  return (
    <UiContext.Provider value={value}>
      {children}
      {notice && (
        <div
          key={noticeKey}
          role="alert"
          className={`studio-toast studio-toast--${noticeTone}${noticePaused ? " is-paused" : ""}`}
          onMouseEnter={pauseNotice}
          onMouseLeave={resumeNotice}
        >
          <div className="studio-toast__body">
            <p className="studio-toast__text">{notice}</p>
            <button
              type="button"
              className="studio-toast__close"
              aria-label="Close alert"
              onClick={() => setNotice(null)}
            >
              ×
            </button>
          </div>
          <div className="studio-toast__track" aria-hidden>
            <div className="studio-toast__bar" />
          </div>
        </div>
      )}
    </UiContext.Provider>
  );
}

export function useUi() {
  const value = useContext(UiContext);
  if (!value) throw new Error("useUi must be used inside Providers");
  return value;
}

export type { Card };
