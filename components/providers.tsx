"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { api, type PublicUser } from "@/lib/client";
import type { Card } from "@/lib/catalog";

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

type UiValue = {
  user: PublicUser | null;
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
  wished: (id: string) => boolean;
  toggleWish: (id: string) => Promise<void>;
  addToCart: (productId: string) => Promise<void>;
  requireAuth: (actionLabel?: string) => boolean;
  notice: string | null;
  setNotice: (value: string | null, tone?: NoticeTone) => void;
};

const UiContext = createContext<UiValue | null>(null);
const WISH_KEY = "sb_wishlist";

export function Providers({ user: initialUser, children }: { user: PublicUser | null; children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState(initialUser);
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
      await api(`/api/cart/${itemId}`, { method: "DELETE" });
      await refreshCart();
      setNotice("Artwork removed from your shopping bag.", "normal");
    },
    [refreshCart, setNotice],
  );

  const updateCartQuantity = useCallback(
    async (itemId: string, quantity: number) => {
      await api(`/api/cart/${itemId}`, {
        method: "PATCH",
        body: JSON.stringify({ quantity }),
      });
      await refreshCart();
    },
    [refreshCart],
  );

  useEffect(() => {
    setUser(initialUser);
  }, [initialUser]);

  useEffect(() => {
    const stored = window.localStorage.getItem(WISH_KEY);
    const local = stored ? (JSON.parse(stored) as string[]) : [];
    if (user) {
      api<{ ids: string[] }>("/api/wishlist")
        .then(async (data) => {
          if (local.length) {
            const merged = await api<{ ids: string[] }>("/api/wishlist", {
              method: "POST",
              body: JSON.stringify({ ids: local, merge: true }),
            });
            setWishes(merged.ids);
            window.localStorage.removeItem(WISH_KEY);
          } else {
            setWishes(data.ids);
          }
        })
        .catch(() => setWishes(local));
    } else {
      setWishes(local);
    }
    refreshCart().catch(() => undefined);
  }, [user, refreshCart]);

  const refreshBalance = useCallback(async () => {
    if (!user) {
      setBalanceCents(0);
      return;
    }
    try {
      const data = await api<{ balanceCents: number }>("/api/account/balance");
      setBalanceCents(typeof data.balanceCents === "number" ? data.balanceCents : 0);
    } catch {
      // Keep previous balance on transient failure
    }
  }, [user]);

  useEffect(() => {
    refreshBalance().catch(() => undefined);
  }, [user, refreshBalance]);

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
      notice,
      setNotice,
      requireAuth,
      wished: (id) => wishes.includes(id),
      toggleWish: async (id) => {
        if (!requireAuth("save favorites")) return;
        const removing = wishes.includes(id);
        const next = removing ? wishes.filter((item) => item !== id) : [...wishes, id];
        setWishes(next);
        const data = await api<{ ids: string[] }>("/api/wishlist", { method: "POST", body: JSON.stringify({ productId: id }) });
        setWishes(data.ids);
        setNotice(removing ? "Removed from favorites." : "Added to favorites.", "normal");
      },
      addToCart: async (productId) => {
        if (!requireAuth("add items to your shopping bag")) return;
        await api("/api/cart", { method: "POST", body: JSON.stringify({ productId, quantity: 1 }) });
        await refreshCart();
        setNotice("Added to your shopping bag.", "normal");
        router.refresh();
      },
    };
  }, [
    user,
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
    notice,
    setNotice,
    router,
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
