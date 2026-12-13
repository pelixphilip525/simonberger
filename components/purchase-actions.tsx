"use client";

import Link from "next/link";
import { useUi } from "@/components/providers";
import { Icon } from "@/components/icons";
import { cn, hasListedPrice } from "@/lib/utils";
import type { Card } from "@/lib/catalog";

export function PurchaseActions({ product }: { product: Card }) {
  const ui = useUi();
  const wished = ui.wished(product.id);
  const sold = product.availability === "SOLD";
  const canBuy = hasListedPrice(product);
  const customizeHref = `/works/${product.slug}/customize`;

  function openBuy() {
    if (!ui.requireAuth("purchase this work")) return;
    if (product.priceCents == null) return;
    ui.open({
      name: "buy",
      productId: product.id,
      title: product.title,
      priceCents: product.priceCents,
    });
  }

  return (
    <div className="work-actions">
      <div className="work-actions__row">
        {sold ? (
          <span className="work-actions__primary work-actions__primary--sold">Sold</span>
        ) : canBuy ? (
          <button type="button" className="work-actions__primary" onClick={openBuy}>
            <Icon name="wallet" className="work-actions__icon" />
            <span>Purchase</span>
          </button>
        ) : (
          <Link href={customizeHref} className="work-actions__primary">
            <Icon name="sliders" className="work-actions__icon" />
            <span>Customize this work</span>
          </Link>
        )}

        {canBuy || sold ? (
          <Link
            href={customizeHref}
            className="work-actions__wish"
            aria-label={`Request a customization of ${product.title}`}
            title="Tailor this existing work to your requirements"
          >
            <Icon name="sliders" />
          </Link>
        ) : null}

        <button
          type="button"
          className={cn("work-actions__wish", wished && "is-wished")}
          aria-pressed={wished}
          aria-label={wished ? "Remove from wishlist" : "Save to wishlist"}
          title={wished ? "Remove from wishlist" : "Save to wishlist"}
          onClick={() => ui.toggleWish(product.id).catch(() => undefined)}
        >
          <Icon name="heart" className={cn(wished && "fill-current")} />
        </button>
      </div>

      {canBuy && (
        <p className="work-actions__hint">
          Prefer a tailored version of this piece?{" "}
          <Link href={customizeHref} className="work-actions__hint-link">
            Submit customization requirements
          </Link>
        </p>
      )}
    </div>
  );
}
