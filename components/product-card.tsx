"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import { Icon } from "@/components/icons";
import { ProgressiveImage } from "@/components/progressive-image";
import { useUi } from "@/components/providers";
import { cn, formatUsd } from "@/lib/utils";
import type { Card } from "@/lib/catalog";
import { api } from "@/lib/client";
import { mediaSizes } from "@/lib/media-url";

export function ProductCard({
  product,
  actionMode = "menu",
}: {
  product: Card;
  actionMode?: "menu" | "wishlist";
}) {
  const ui = useUi();
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const workHref = `/works/${product.slug}`;
  const customizeHref = `/works/${product.slug}/customize`;
  const prefetchWork = () => {
    router.prefetch(workHref);
    router.prefetch(customizeHref);
  };
  const [expandVisible, setExpandVisible] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const menuTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wished = ui.wished(product.id);
  const inCart = ui.inCart(product.id);
  const callMark = ui.callForProduct(product.id);
  const { medium, frame } = splitMaterial(product.material);
  const hasDiscount =
    product.priceCents != null &&
    product.priceCents > 0 &&
    product.discountedPriceCents != null &&
    product.discountedPriceCents > 0 &&
    product.discountedPriceCents < product.priceCents;
  const displayPriceCents = hasDiscount ? product.discountedPriceCents! : product.priceCents;
  const priceLabel =
    displayPriceCents != null && displayPriceCents > 0
      ? formatUsd(displayPriceCents)
      : availabilityLine(product.availability);
  const sold = product.availability === "SOLD";
  const canBuy = product.priceCents != null && product.availability !== "SOLD" && product.availability !== "ARCHIVED";

  async function add() {
    setPending(true);
    try {
      await ui.addToCart(product.id);
    } catch (reason) {
      ui.setNotice(reason instanceof Error ? reason.message : "Could not add this work.", "error");
    } finally {
      setPending(false);
    }
  }

  function openBuy() {
    if (!ui.requireAuth("purchase this work")) return;
    if (product.priceCents == null) {
      ui.setNotice("This work has no listed price. Commission a similar piece instead.", "warning");
      return;
    }
    ui.open({ name: "buy", productId: product.id, title: product.title, priceCents: product.priceCents });
  }

  function openPreview(event: MouseEvent) {
    event.preventDefault();
    event.stopPropagation();
    if (!product.image) return;
    ui.open({
      name: "preview",
      src: product.image,
      alt: product.imageAlt,
      title: product.title,
      category: product.category,
      material: product.material,
      priceCents: displayPriceCents,
      purchasable: product.purchasable,
      availability: product.availability,
    });
  }

  const clearHoverTimer = useCallback(() => {
    if (hoverTimer.current) {
      clearTimeout(hoverTimer.current);
      hoverTimer.current = null;
    }
  }, []);

  const clearMenuTimer = useCallback(() => {
    if (menuTimer.current) {
      clearTimeout(menuTimer.current);
      menuTimer.current = null;
    }
  }, []);

  useEffect(() => () => {
    clearHoverTimer();
    clearMenuTimer();
  }, [clearHoverTimer, clearMenuTimer]);

  const onMenuEnter = useCallback(() => {
    clearMenuTimer();
    menuTimer.current = setTimeout(() => setMenuOpen(true), 120);
  }, [clearMenuTimer]);

  const onMenuLeave = useCallback(() => {
    clearMenuTimer();
    setMenuOpen(false);
  }, [clearMenuTimer]);

  const onPointerEnter = useCallback(() => {
    clearHoverTimer();
    hoverTimer.current = setTimeout(() => setExpandVisible(true), 80);
  }, [clearHoverTimer]);

  const onPointerLeave = useCallback(() => {
    clearHoverTimer();
    setExpandVisible(false);
  }, [clearHoverTimer]);

  return (
    <article
      className={cn("artwork-card group", expandVisible && "is-expand-visible")}
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
    >
      <div className="artwork-card__media">
        <Link href={workHref} prefetch={false} onMouseEnter={prefetchWork} onFocus={prefetchWork} className="artwork-card__media-link">
          {product.image ? (
            <ProgressiveImage src={product.image} alt={product.imageAlt} sizes={mediaSizes("card")} />
          ) : (
            <span className="text-sm text-[var(--gallery-muted,#62645F)]">Photograph to follow</span>
          )}
        </Link>

        {product.image && (
          <button
            type="button"
            className="artwork-card__expand focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#103F38]"
            aria-label="View full-size artwork"
            onClick={openPreview}
          >
            <Icon name="expand" />
          </button>
        )}
      </div>

      <div className="artwork-card__body">
        <div className="artwork-card__heading">
          <h3 className="artwork-card__title">
            <Link
              href={workHref}
              prefetch={false}
              onMouseEnter={prefetchWork}
              onFocus={prefetchWork}
              className="transition hover:text-[#103F38] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#103F38]"
            >
              {product.title}
            </Link>
          </h3>
          <p className="artwork-card__category">{product.category}</p>
        </div>

        <div className="artwork-card__specs">
          <div className="artwork-card__spec">
            <div className="artwork-card__spec-label">
              <Icon name="layers" />
              <span>Medium</span>
            </div>
            <p className="artwork-card__spec-value">{medium || "—"}</p>
          </div>
          <div className="artwork-card__spec">
            <div className="artwork-card__spec-label">
              <Icon name="frame" />
              <span>Frame</span>
            </div>
            <p className="artwork-card__spec-value">{frame || "—"}</p>
          </div>
          <div className="artwork-card__spec">
            <div className="artwork-card__spec-label">
              <Icon name="tag" />
              <span>Price</span>
            </div>
            <p className="artwork-card__spec-value">{priceLabel}</p>
          </div>
        </div>

        <div className="artwork-card__actions">
          {sold ? (
            <span className="artwork-card__cta pointer-events-none !bg-transparent !text-[#62645F] !border-[#E5E0DA]">
              Sold
            </span>
          ) : canBuy ? (
            <button type="button" className="artwork-card__cta" onClick={openBuy}>
              <Icon name="wallet" className="artwork-card__cta-icon" />
              <span className="artwork-card__cta-label">Purchase</span>
            </button>
          ) : (
            <Link href={customizeHref} prefetch={false} onMouseEnter={prefetchWork} onFocus={prefetchWork} className="artwork-card__cta">
              <Icon name="sliders" className="artwork-card__cta-icon" />
              <span className="artwork-card__cta-label">Customize</span>
            </Link>
          )}

          <Link
            href={customizeHref}
            prefetch={false}
            onMouseEnter={prefetchWork}
            onFocus={prefetchWork}
            className="artwork-card__wish artwork-card__enquire"
            aria-label={`Customize ${product.title} to your requirements`}
            title="Request a customization of this existing work"
          >
            <Icon name="sliders" />
          </Link>

          {actionMode === "wishlist" ? (
            <button
              type="button"
              className="artwork-card__wish artwork-card__wish--saved focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#103F38]"
              aria-pressed={wished}
              aria-label={wished ? "Remove from wishlist" : "Save to wishlist"}
              title={wished ? "Remove from wishlist" : "Save to wishlist"}
              onClick={() => {
                const wasWished = wished;
                ui.toggleWish(product.id)
                  .then(() => {
                    ui.setNotice(
                      wasWished ? "Removed from your wishlist." : "Artwork restored to your wishlist.",
                      "normal",
                    );
                  })
                  .catch(() => {
                    ui.setNotice("Unable to update your wishlist. Please try again.", "error");
                  });
              }}
            >
              <Icon name="heart" className={cn(wished && "fill-current")} />
            </button>
          ) : (
            <div
              className={cn("artwork-card__menu-wrap", menuOpen && "is-open")}
              onPointerEnter={onMenuEnter}
              onPointerLeave={onMenuLeave}
            >
              <button
                type="button"
                className="artwork-card__wish artwork-card__menu-trigger focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#103F38]"
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                aria-label={
                  [
                    "More actions",
                    wished ? "saved in favorites" : null,
                    inCart ? "in basket" : null,
                    callMark
                      ? callMark.dueToday
                        ? "call reserved for today"
                        : "call reserved"
                      : null,
                  ]
                    .filter(Boolean)
                    .join(" — ")
                }
                onClick={() => setMenuOpen((open) => !open)}
              >
                <Icon name="more" />
                {(wished || inCart || callMark) && (
                  <span className="artwork-card__menu-badges" aria-hidden>
                    {callMark ? (
                      <span
                        className={cn(
                          "artwork-card__menu-badge",
                          callMark.dueToday && "artwork-card__menu-badge--call-due",
                        )}
                        title={
                          callMark.dueToday
                            ? `Call scheduled for today · ${callMark.preferredTime}`
                            : `Call reserved · ${callMark.preferredDate} ${callMark.preferredTime}`
                        }
                      >
                        <Icon name="phone" />
                      </span>
                    ) : null}
                    {wished ? (
                      <span className="artwork-card__menu-badge" title="Saved in favorites">
                        <Icon name="heart" className="fill-current" />
                      </span>
                    ) : null}
                    {inCart ? (
                      <span className="artwork-card__menu-badge" title="In basket">
                        <Icon name="basket" />
                      </span>
                    ) : null}
                  </span>
                )}
              </button>

              <div className="artwork-card__menu" role="menu" aria-hidden={!menuOpen}>
                <button
                  type="button"
                  role="menuitem"
                  className={cn(
                    "artwork-card__menu-item",
                    wished && "is-active",
                    !ui.user && "cursor-not-allowed opacity-45",
                  )}
                  disabled={!ui.user}
                  title={!ui.user ? "Sign in to save artworks" : undefined}
                  tabIndex={menuOpen && ui.user ? 0 : -1}
                  onClick={() => ui.toggleWish(product.id).catch(() => undefined)}
                >
                  <Icon name="heart" className={cn("artwork-card__menu-icon", wished && "fill-current")} />
                  <span>{wished ? "Saved in Favorites" : "Add to Favorites"}</span>
                </button>
                {inCart ? (
                  <Link
                    href="/cart"
                    prefetch={false}
                    role="menuitem"
                    className="artwork-card__menu-item is-active"
                    tabIndex={menuOpen ? 0 : -1}
                  >
                    <Icon name="check" className="artwork-card__menu-icon" />
                    <span>In Cart · View Bag</span>
                  </Link>
                ) : (
                  <button
                    type="button"
                    role="menuitem"
                    className={cn(
                      "artwork-card__menu-item",
                      (!ui.user || pending || sold || !canBuy) && "cursor-not-allowed opacity-45",
                    )}
                    disabled={!ui.user || pending || sold || !canBuy}
                    title={!ui.user ? "Sign in to add to cart" : undefined}
                    tabIndex={menuOpen && ui.user ? 0 : -1}
                    onClick={add}
                  >
                    <Icon name="basket" className="artwork-card__menu-icon" />
                    <span>{sold ? "Sold" : pending ? "Adding…" : "Add to Cart"}</span>
                  </button>
                )}
                <Link
                  href={customizeHref}
                  prefetch={false}
                  role="menuitem"
                  className="artwork-card__menu-item"
                  tabIndex={menuOpen ? 0 : -1}
                >
                  <Icon name="sliders" className="artwork-card__menu-icon" />
                  <span>Customize this work</span>
                </Link>
                {callMark ? (
                  <Link
                    href="/account/calls"
                    prefetch={false}
                    role="menuitem"
                    className={cn(
                      "artwork-card__menu-item is-active",
                      callMark.dueToday && "artwork-card__menu-item--call-due",
                    )}
                    tabIndex={menuOpen ? 0 : -1}
                  >
                    <Icon name="phone" className="artwork-card__menu-icon" />
                    <span>
                      {callMark.dueToday
                        ? `Call today · ${callMark.preferredTime}`
                        : `Call reserved · ${callMark.preferredDate}`}
                    </span>
                  </Link>
                ) : null}
              </div>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

function splitMaterial(material: string | null) {
  if (!material) return { medium: null as string | null, frame: null as string | null };
  const parts = material
    .split(",")
    .map((part) => formatSpec(part.trim()))
    .filter(Boolean);
  if (parts.length >= 2) return { medium: parts[0], frame: parts.slice(1).join(", ") };
  const lower = material.toLowerCase();
  if (lower.includes("frame")) return { medium: "Glass", frame: formatSpec(material) };
  return { medium: formatSpec(material), frame: null };
}

function formatSpec(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return trimmed;
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1).toLowerCase();
}

function availabilityLine(availability: string) {
  if (availability === "SOLD") return "Sold";
  if (availability === "AVAILABLE") return "Available";
  return "On request";
}

export function ProductGrid({
  products,
  actionMode = "menu",
  gridClassName,
}: {
  products: Card[];
  actionMode?: "menu" | "wishlist";
  gridClassName?: string;
}) {
  const ui = useUi();
  const [priced, setPriced] = useState(products);
  const ids = useMemo(() => products.map((product) => product.id).join(","), [products]);

  useEffect(() => {
    setPriced(products);
  }, [products]);

  useEffect(() => {
    if (!ui.sessionReady || !ui.user || !products.length) return;
    let cancelled = false;
    api<{ products: Card[] }>("/api/catalog/prices", {
      method: "POST",
      body: JSON.stringify({ ids: products.map((product) => product.id) }),
    })
      .then((data) => {
        if (!cancelled && Array.isArray(data.products)) setPriced(data.products);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [ui.sessionReady, ui.user, ids, products]);

  if (!priced.length) {
    return (
      <p className="rounded-lg border border-[#E5E0DA] bg-[#FAF7F3] px-6 py-16 text-center text-[#62645F]">
        No works match these filters.
      </p>
    );
  }
  return (
    <div className="artwork-gallery">
      <div className={cn("artwork-grid", gridClassName)}>
        {priced.map((product) => (
          <ProductCard key={product.id} product={product} actionMode={actionMode} />
        ))}
      </div>
    </div>
  );
}
