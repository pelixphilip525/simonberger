"use client";

import Link from "next/link";
import { useUi } from "@/components/providers";
import { Icon } from "@/components/icons";
import { cn } from "@/lib/utils";
import type { Card } from "@/lib/catalog";

export function PurchaseActions({ product }: { product: Card }) {
  const ui = useUi();
  const wished = ui.wished(product.id);
  const sold = product.availability === "SOLD";
  const canBuy = product.purchasable && product.priceCents != null;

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
            <Icon name="bag" className="work-actions__icon" />
            <span>Purchase</span>
          </button>
        ) : (
          <Link href={`/commissions/new?work=${product.slug}`} className="work-actions__primary">
            <Icon name="filePen" className="work-actions__icon" />
            <span>Commission similar</span>
          </Link>
        )}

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
    </div>
  );
}
