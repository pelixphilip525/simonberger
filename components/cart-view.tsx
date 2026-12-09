"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { useUi } from "@/components/providers";
import { formatUsd } from "@/lib/utils";
import { Button } from "@/components/ui";
import type { Card } from "@/lib/catalog";

type Item = { id: string; quantity: number; product: Card };

export function CartView() {
  const ui = useUi();
  const [items, setItems] = useState<Item[] | null>(null);
  const [error, setError] = useState("");

  async function load() {
    const data = await api<{ items: Item[] }>("/api/cart");
    setItems(data.items);
    await ui.refreshCart();
  }

  useEffect(() => {
    load().catch((reason) => setError(reason.message));
  }, []);

  if (!items) return <p className="text-sm text-stone">Loading the cart</p>;
  if (!items.length) {
    return (
      <div className="border border-line bg-white px-6 py-16 text-center">
        <h1 className="font-serif text-4xl">Your cart is empty</h1>
        <p className="mt-3 text-sm text-stone">Works with a published price can be added here. Others can be requested from their page.</p>
        <div className="mt-6">
          <Button href="/works">Browse works</Button>
        </div>
      </div>
    );
  }

  const hasUnpriced = items.some((item) => item.product.priceCents == null);
  const subtotal = items.reduce((sum, item) => sum + (item.product.priceCents || 0) * item.quantity, 0);

  return (
    <div className="grid gap-10 lg:grid-cols-[1.4fr_0.6fr]">
      <ul className="space-y-4">
        {items.map((item) => (
          <li key={item.id} className="grid grid-cols-[96px_1fr] gap-4 border border-line bg-white p-4">
            {item.product.image && <img src={item.product.image} alt="" className="h-24 w-24 bg-sand object-contain" />}
            <div>
              <Link href={`/works/${item.product.slug}`} className="font-serif text-2xl">{item.product.title}</Link>
              <p className="mt-1 text-sm text-stone">{formatUsd(item.product.priceCents)}</p>
              <div className="mt-3 flex items-center gap-3 text-sm">
                {!item.product.isUnique && (
                  <label>
                    Qty
                    <input
                      className="ml-2 w-16 border border-line px-2 py-1"
                      type="number"
                      min={1}
                      max={5}
                      defaultValue={item.quantity}
                      onChange={async (event) => {
                        await api(`/api/cart/${item.id}`, { method: "PATCH", body: JSON.stringify({ quantity: Number(event.target.value) }) });
                        await load();
                      }}
                    />
                  </label>
                )}
                <button className="text-stone hover:text-red-800" onClick={() => ui.open({ name: "remove", itemId: item.id, title: item.product.title })}>
                  Remove
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>
      <aside className="h-fit border border-line bg-white p-5">
        <p className="text-[11px] uppercase tracking-[0.16em] text-stone">Summary</p>
        <p className="mt-3 flex justify-between text-sm"><span>Subtotal</span><span>{hasUnpriced ? "Price on request" : formatUsd(subtotal)}</span></p>
        <p className="mt-2 text-xs leading-relaxed text-stone">Shipping and any tax are calculated at checkout, before you pay.</p>
        {error && <p className="mt-3 text-sm text-red-800">{error}</p>}
        <Button href="/checkout" className="mt-5 w-full">Checkout</Button>
      </aside>
    </div>
  );
}
