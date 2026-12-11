"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useUi } from "@/components/providers";
import { Icon } from "@/components/icons";
import { cn } from "@/lib/utils";
import type { Card } from "@/lib/catalog";

export function PurchaseActions({ product }: { product: Card }) {
  const ui = useUi();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const wished = ui.wished(product.id);
  const inCart = ui.inCart(product.id);
  const sold = product.availability === "SOLD";

  async function add(buyNow = false) {
    if (!ui.requireAuth(buyNow ? "proceed to checkout" : "add items to your basket")) return;
    if (inCart) {
      router.push(buyNow ? "/checkout" : "/cart");
      return;
    }
    setLoading(true);
    try {
      await ui.addToCart(product.id);
      if (buyNow) router.push("/checkout");
    } catch (reason) {
      ui.setNotice(reason instanceof Error ? reason.message : "Could not add this work.", "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="work-actions">
      <div className="work-actions__row">
        {sold ? (
          <span className="work-actions__primary work-actions__primary--sold">Sold</span>
        ) : product.purchasable ? (
          <button
            type="button"
            className={cn(
              "work-actions__primary",
              inCart && "!bg-[#E9EDE6] !text-[#103F38] !border-[#103F38]/30 hover:!bg-[#dde5d8]",
            )}
            disabled={loading}
            aria-busy={loading}
            onClick={() => add(false)}
          >
            <Icon name={inCart ? "check" : "basket"} className="work-actions__icon" />
            <span>{loading ? "Adding…" : inCart ? "In Cart · View Bag" : "Add to Cart"}</span>
          </button>
        ) : (
          <button
            type="button"
            className="work-actions__primary"
            onClick={() => {
              if (!ui.requireAuth("request an acquisition")) return;
              ui.open({ name: "acquire", productId: product.id, title: product.title });
            }}
          >
            <Icon name="chat" className="work-actions__icon" />
            <span>Request to Acquire</span>
          </button>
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

      {product.purchasable && !sold && (
        <button
          type="button"
          className="work-actions__buy-now"
          disabled={loading}
          onClick={() => add(true)}
        >
          Buy Now
        </button>
      )}
    </div>
  );
}
