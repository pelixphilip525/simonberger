"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api } from "@/lib/client";
import { Icon } from "@/components/icons";
import { ProductGrid } from "@/components/product-card";
import { useUi } from "@/components/providers";
import { readWishlistSnapshot, writeWishlistSnapshot } from "@/lib/wishlist-cache";
import { resolveWishlistViewState } from "@/lib/wishlist-view-state";
import type { Card } from "@/lib/catalog";

type SortMode = "recent" | "oldest" | "title-asc" | "title-desc";

type WishlistPayload = {
  ids: string[];
  products?: Card[];
};

export function WishlistView() {
  const { user, sessionReady, wishes, wishesReady } = useUi();
  const [catalog, setCatalog] = useState<Record<string, Card>>({});
  const [failed, setFailed] = useState(false);
  const [sort, setSort] = useState<SortMode>("recent");
  const catalogRef = useRef(catalog);
  const requestId = useRef(0);
  catalogRef.current = catalog;

  const applyProducts = useCallback((products: Card[]) => {
    setCatalog((prev) => {
      const next = { ...prev };
      for (const card of products) next[card.id] = card;
      return next;
    });
  }, []);

  const loadWishlist = useCallback(async () => {
    const id = ++requestId.current;
    setFailed(false);

    if (!user) {
      const ids = wishes ?? [];
      const needed = ids.filter((productId) => !catalogRef.current[productId]);
      if (!needed.length) return;
      const cards = await Promise.all(
        needed.map((productId) => api<Card>(`/api/products/id/${productId}`).catch(() => null)),
      );
      if (id !== requestId.current) return;
      const valid = cards.filter((item): item is Card => Boolean(item));
      if (!valid.length && needed.length) {
        setFailed(true);
        return;
      }
      applyProducts(valid);
      return;
    }

    const snapshot = readWishlistSnapshot(user.id);
    if (snapshot?.products.length) applyProducts(snapshot.products);

    try {
      const data = await api<WishlistPayload>("/api/wishlist?view=full");
      if (id !== requestId.current) return;
      const products = Array.isArray(data.products) ? data.products : [];
      applyProducts(products);
      writeWishlistSnapshot(user.id, data.ids || [], products);
      if ((data.ids || []).length > 0 && products.length === 0) setFailed(true);
    } catch {
      if (id !== requestId.current) return;
      if (!snapshot?.products.length) setFailed(true);
    }
  }, [applyProducts, user, wishes]);

  useEffect(() => {
    if (!sessionReady || !wishesReady) return;
    void loadWishlist();
    return () => {
      requestId.current += 1;
    };
  }, [sessionReady, wishesReady, wishes, loadWishlist]);

  const wishIds = wishes ?? [];
  const products = useMemo(() => {
    const base = wishIds.map((id) => catalog[id]).filter((item): item is Card => Boolean(item));
    if (sort === "recent") return [...base].reverse();
    if (sort === "oldest") return base;
    if (sort === "title-asc") return [...base].sort((a, b) => a.title.localeCompare(b.title));
    return [...base].sort((a, b) => b.title.localeCompare(a.title));
  }, [wishIds, catalog, sort]);

  const view = resolveWishlistViewState({
    sessionReady,
    wishesReady,
    wishCount: wishIds.length,
    productCount: products.length,
    failed,
  });

  if (view === "loading") {
    return (
      <div className="wishlist-skeletons" aria-label="Loading wishlist" aria-busy="true">
        {[0, 1, 2].map((key) => (
          <div key={key} className="wishlist-skeleton">
            <div className="wishlist-skeleton__media" />
            <div className="wishlist-skeleton__line wishlist-skeleton__line--lg" />
            <div className="wishlist-skeleton__line wishlist-skeleton__line--sm" />
            <div className="wishlist-skeleton__btn" />
          </div>
        ))}
      </div>
    );
  }

  if (view === "error") {
    return (
      <section className="wishlist-empty" role="alert">
        <span className="wishlist-empty__icon" aria-hidden>
          <Icon name="shield" />
        </span>
        <h2 className="wishlist-empty__title">Your wishlist could not be loaded.</h2>
        <p className="wishlist-empty__text">Please try again to view your saved artworks.</p>
        <button
          type="button"
          className="wishlist-empty__primary"
          onClick={() => {
            void loadWishlist();
          }}
        >
          <span>Try Again</span>
        </button>
      </section>
    );
  }

  if (view === "empty") {
    return (
      <section className="wishlist-empty" aria-labelledby="wishlist-empty-heading">
        <div className="wishlist-empty__texture" aria-hidden />
        <span className="wishlist-empty__icon" aria-hidden>
          <Icon name="heart" />
        </span>
        <h2 id="wishlist-empty-heading" className="wishlist-empty__title">
          Your collection begins here
        </h2>
        <p className="wishlist-empty__text">
          Discover Simon Berger&apos;s distinctive works in glass. Save the pieces that inspire you by selecting the
          heart icon, and return to them whenever you wish.
        </p>
        <Link href="/works" className="wishlist-empty__primary">
          <span>Explore the Collection</span>
          <Icon name="arrow" className="wishlist-empty__arrow" />
        </Link>
        <Link href="/commissions" className="wishlist-empty__secondary">
          <span>Discover Bespoke Commissions</span>
          <Icon name="arrow" className="wishlist-empty__secondary-arrow" />
        </Link>
      </section>
    );
  }

  const countLabel = `${products.length} ${products.length === 1 ? "saved artwork" : "saved artworks"}`;

  return (
    <div className="wishlist-populated">
      <div className="wishlist-toolbar">
        <p className="wishlist-count">
          <Icon name="heart" className="wishlist-count__icon fill-current" />
          <span>{countLabel}</span>
        </p>

        <div className="wishlist-sort">
          <label htmlFor="wishlist-sort-select" className="wishlist-sort__label">
            Sort by:
          </label>
          <div className="wishlist-sort__wrap">
            <select
              id="wishlist-sort-select"
              className="wishlist-sort__select"
              value={sort}
              onChange={(event) => setSort(event.target.value as SortMode)}
            >
              <option value="recent">Recently saved</option>
              <option value="oldest">Oldest saved</option>
              <option value="title-asc">Title: A–Z</option>
              <option value="title-desc">Title: Z–A</option>
            </select>
            <span className="wishlist-sort__chevron" aria-hidden>
              <Icon name="chevronDown" />
            </span>
          </div>
        </div>
      </div>

      <ProductGrid
        products={products}
        actionMode="wishlist"
        gridClassName={products.length === 3 ? "wishlist-grid--three" : undefined}
      />

      <div className="wishlist-continue">
        <Link href="/works" className="wishlist-continue__link">
          <span>Continue Exploring</span>
          <Icon name="arrow" className="wishlist-continue__arrow" />
        </Link>
        <p className="wishlist-continue__sub">Discover more works from Simon Berger&apos;s collection.</p>
      </div>
    </div>
  );
}
