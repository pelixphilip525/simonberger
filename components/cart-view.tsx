"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useUi, type CartLine } from "@/components/providers";
import { Icon } from "@/components/icons";
import { WalletConnectModal } from "@/components/wallet-connect-modal";
import { formatUsd } from "@/lib/utils";

function formatMaterialLine(material: string | null) {
  if (!material) return null;
  const parts = material
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1));
  if (parts.length >= 2) return parts.join(" · ");
  if (material.toLowerCase().includes("frame")) return `Glass · ${parts[0] || material}`;
  return parts[0] || material;
}

function PriceDisplay({ cents, size = "card" }: { cents: number | null; size?: "card" | "summary" }) {
  if (cents == null) {
    return (
      <span className={size === "summary" ? "font-serif text-[24px] font-medium text-[#103F38]" : "font-serif text-[20px] font-medium text-[#103F38]"}>
        Price on request
      </span>
    );
  }
  const formatted = formatUsd(cents).replace(/\s*USD$/, "");
  return (
    <span className="inline-flex items-baseline gap-1.5 whitespace-nowrap">
      <span
        className={
          size === "summary"
            ? "font-serif text-[28px] font-medium leading-none text-[#103F38] sm:text-[32px]"
            : "font-serif text-[22px] font-medium leading-none text-[#103F38] sm:text-[24px]"
        }
      >
        {formatted}
      </span>
      <span className="font-sans text-[12px] font-medium uppercase tracking-[0.06em] text-[#62645F]">
        USD
      </span>
    </span>
  );
}

function ShoppingBagHeader({ isEmpty }: { isEmpty: boolean }) {
  return (
    <header className="mb-8">
      <nav aria-label="Breadcrumb" className="mb-6">
        <ol className="flex flex-wrap items-center gap-2 text-[13px] font-normal">
          <li>
            <Link href="/" className="text-[#62645F] transition-colors hover:text-[#103F38]">
              Home
            </Link>
          </li>
          <li aria-hidden className="flex items-center text-[#62645F]">
            <Icon name="chevronRight" className="h-3 w-3" />
          </li>
          <li>
            <span aria-current="page" className="font-medium text-[#103F38]">
              Shopping Bag
            </span>
          </li>
        </ol>
      </nav>

      <div className="flex items-center gap-4">
        <span className="text-[11px] font-medium uppercase tracking-[2.2px] text-[#103F38]">
          Artwork Acquisition
        </span>
        <span className="h-px w-20 bg-[#DEDAD4]" aria-hidden />
      </div>

      <h1 className="mt-3.5 mb-3 font-serif text-[clamp(36px,4.5vw,64px)] font-medium leading-[1.1] tracking-[-1.2px] text-[#171917]">
        My Shopping Bag
      </h1>

      {isEmpty ? (
        <p className="font-serif text-[20px] italic font-normal leading-[1.45] text-[#103F38] sm:text-[23px]">
          Discover a work that belongs in your collection.
        </p>
      ) : (
        <>
          <p className="font-serif text-[20px] italic font-normal leading-[1.45] text-[#103F38] sm:text-[23px]">
            A considered selection of works for your collection.
          </p>
          <p className="mt-2 text-[15px] leading-[1.65] text-[#62645F] sm:text-[16px]">
            Review your selected artworks before proceeding with your acquisition.
          </p>
        </>
      )}
    </header>
  );
}

function CartLoadingState() {
  return (
    <div aria-busy="true" aria-label="Loading your shopping bag">
      <ShoppingBagHeader isEmpty />
      <div className="mt-6 grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1.85fr)_minmax(0,1fr)]">
        <div className="flex gap-6 rounded-[16px] border border-[#DEDAD4] bg-[#FAF7F3] p-6">
          <div className="h-[140px] w-[140px] shrink-0 animate-pulse rounded-[12px] bg-[#EAE6E1] sm:h-[160px] sm:w-[160px]" />
          <div className="flex-1 space-y-3 py-1">
            <div className="h-3 w-24 animate-pulse rounded bg-[#EAE6E1]" />
            <div className="h-7 w-48 animate-pulse rounded bg-[#EAE6E1]" />
            <div className="h-4 w-36 animate-pulse rounded bg-[#EAE6E1]" />
            <div className="h-4 w-44 animate-pulse rounded bg-[#EAE6E1]" />
          </div>
        </div>
        <div className="space-y-4 rounded-[16px] border border-[#DEDAD4] bg-[#FAF7F3] p-7">
          <div className="h-7 w-40 animate-pulse rounded bg-[#EAE6E1]" />
          <div className="h-px w-full bg-[#DEDAD4]" />
          <div className="h-4 w-full animate-pulse rounded bg-[#EAE6E1]" />
          <div className="h-4 w-full animate-pulse rounded bg-[#EAE6E1]" />
          <div className="h-[54px] w-full animate-pulse rounded-[10px] bg-[#EAE6E1]" />
        </div>
      </div>
    </div>
  );
}

function CartErrorState({ onRetry, retrying }: { onRetry: () => void; retrying: boolean }) {
  return (
    <div>
      <ShoppingBagHeader isEmpty />
      <div
        role="alert"
        className="mt-8 flex min-h-[340px] w-full flex-col items-center justify-center rounded-[16px] border border-[#DEDAD4] bg-[#FAF7F3] px-6 py-14 text-center sm:px-12"
      >
        <div className="flex h-[72px] w-[72px] items-center justify-center rounded-full bg-[#E9EDE6] text-[#A33D36] sm:h-[84px] sm:w-[84px]">
          <Icon name="alertCircle" className="h-9 w-9" />
        </div>
        <h2 className="mt-6 font-serif text-[28px] font-medium leading-[1.2] text-[#171917] sm:text-[34px]">
          Your shopping bag could not be loaded.
        </h2>
        <p className="mt-3 max-w-[460px] text-[15px] leading-[1.7] text-[#62645F]">
          Please try again to review your selected artworks.
        </p>
        <button
          type="button"
          onClick={onRetry}
          disabled={retrying}
          className="mt-6 inline-flex h-[52px] items-center justify-center gap-3 rounded-[10px] bg-[#103F38] px-7 text-[15px] font-semibold text-white transition-colors duration-150 hover:bg-[#185349] active:bg-[#0B302A] disabled:opacity-60"
        >
          <span>{retrying ? "Loading…" : "Try Again"}</span>
        </button>
      </div>
    </div>
  );
}

function EmptyCartState({ headingRef }: { headingRef: React.RefObject<HTMLHeadingElement | null> }) {
  return (
    <div className="mt-8 flex min-h-[380px] w-full flex-col items-center justify-center rounded-[16px] border border-[#DEDAD4] bg-[#FAF7F3] px-5 py-10 text-center sm:min-h-[420px] sm:px-14 sm:py-16">
      <div className="flex h-[72px] w-[72px] items-center justify-center rounded-full bg-[#E9EDE6] text-[#103F38] sm:h-[88px] sm:w-[88px]">
        <Icon name="shoppingBag" className="h-9 w-9 sm:h-[42px] sm:w-[42px]" />
      </div>

      <h2
        ref={headingRef}
        tabIndex={-1}
        className="mt-6 font-serif text-[28px] font-medium leading-[1.2] text-[#171917] focus:outline-none sm:text-[36px]"
      >
        Your shopping bag is empty
      </h2>

      <p className="mt-3 max-w-[500px] text-[15px] leading-[1.7] text-[#62645F] sm:text-[16px]">
        Explore Simon Berger&rsquo;s distinctive works in glass and discover a piece that speaks to you.
      </p>

      <Link
        href="/works"
        className="mt-6 inline-flex h-[52px] items-center justify-center gap-3 rounded-[10px] bg-[#103F38] px-[26px] text-[15px] font-semibold text-white transition-colors duration-150 hover:bg-[#185349] active:bg-[#0B302A]"
      >
        <span>Explore the Collection</span>
        <Icon name="arrowRight" className="h-[18px] w-[18px]" />
      </Link>

      <Link
        href="/wishlist"
        className="mt-4 inline-flex min-h-[44px] items-center gap-2 text-[14px] font-medium text-[#103F38] underline-offset-4 transition-colors hover:text-[#185349] hover:underline"
      >
        <Icon name="heart" className="h-4 w-4" />
        <span>View My Wishlist</span>
        <Icon name="arrowRight" className="h-3.5 w-3.5" />
      </Link>

      <div className="mt-7 w-full max-w-[640px] border-t border-[#DEDAD4] pt-6">
        <p className="mx-auto flex max-w-[540px] items-start justify-center gap-2.5 text-[12.5px] leading-[1.6] text-[#62645F]">
          <Icon name="info" className="mt-0.5 h-4 w-4 shrink-0 text-[#62645F]" />
          <span>
            Artworks with confirmed prices and direct purchase availability can be added to your bag. Other works may be requested directly from their artwork page.
          </span>
        </p>
      </div>
    </div>
  );
}

function CartItemCard({
  item,
  selected,
  onToggleSelect,
  removing,
  onRemove,
  onQuantityChange,
}: {
  item: CartLine;
  selected: boolean;
  onToggleSelect: (itemId: string) => void;
  removing: boolean;
  onRemove: (item: CartLine) => void;
  onQuantityChange: (itemId: string, quantity: number) => void;
}) {
  const { product } = item;
  const materialLine = formatMaterialLine(product.material);
  const unavailable = !product.purchasable;

  return (
    <li
      className={`rounded-[12px] border bg-[#FAF7F3] p-4 transition-colors sm:rounded-[16px] sm:p-6 ${
        selected ? "border-[#103F38]/45" : "border-[#DEDAD4] opacity-80"
      }`}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-5">
        <label className="inline-flex cursor-pointer items-center gap-2 self-start pt-1">
          <input
            type="checkbox"
            checked={selected}
            onChange={() => onToggleSelect(item.id)}
            aria-label={`Select ${product.title} for purchase`}
            className="h-5 w-5 cursor-pointer rounded border-[#DEDAD4] accent-[#103F38]"
          />
          <span className="text-[12px] font-medium text-[#62645F] sm:sr-only">
            {selected ? "Selected" : "Select"}
          </span>
        </label>

        <Link
          href={`/works/${product.slug}`}
          className="block h-[112px] w-[112px] shrink-0 overflow-hidden rounded-[12px] bg-[#EAE6E1] sm:h-[160px] sm:w-[160px]"
        >
          {product.image ? (
            <img
              src={product.image}
              alt={product.imageAlt || product.title}
              className="h-full w-full object-contain object-center"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-xs text-[#62645F]">
              No image
            </div>
          )}
        </Link>

        <div className="flex min-w-0 flex-1 flex-col justify-between gap-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
            <div className="min-w-0">
              <p className="text-[10.5px] font-medium uppercase tracking-[1.5px] text-[#62645F]">
                {product.category}
              </p>
              <h2 className="mt-1 font-serif text-[24px] font-medium leading-[1.2] text-[#171917] sm:text-[30px]">
                <Link
                  href={`/works/${product.slug}`}
                  className="transition-colors hover:text-[#103F38]"
                >
                  {product.title}
                </Link>
              </h2>
              <p className="mt-1.5 text-[13.5px] leading-[1.6] text-[#62645F]">
                Simon Berger
              </p>
              {materialLine && (
                <p className="text-[13.5px] leading-[1.6] text-[#62645F]">
                  {materialLine}
                </p>
              )}
              {unavailable && (
                <p role="status" className="mt-2 text-[13px] font-medium text-[#A33D36]">
                  This artwork is no longer available for direct purchase.
                </p>
              )}
            </div>

            <div className="shrink-0 sm:pt-0.5 sm:text-right">
              <PriceDisplay cents={product.priceCents != null ? product.priceCents * item.quantity : null} />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1">
            {!product.isUnique && !unavailable && (
              <label className="inline-flex min-h-[44px] items-center gap-2 text-[13px] text-[#62645F]">
                <span>Qty</span>
                <input
                  type="number"
                  min={1}
                  max={5}
                  value={item.quantity}
                  onChange={(event) => {
                    const next = Math.max(1, Math.min(5, Number(event.target.value) || 1));
                    onQuantityChange(item.id, next);
                  }}
                  className="h-9 w-16 rounded-[8px] border border-[#D7D2CC] bg-white px-2.5 text-center text-[13px] text-[#171917]"
                />
              </label>
            )}

            <button
              type="button"
              disabled={removing}
              onClick={() => onRemove(item)}
              aria-label={`Remove ${product.title} from your shopping bag`}
              className="inline-flex min-h-[44px] items-center gap-2 text-[13px] font-medium text-[#62645F] underline-offset-4 transition-colors hover:text-[#A33D36] hover:underline disabled:opacity-50"
            >
              <Icon name="trash2" className="h-4 w-4 shrink-0" />
              <span>{removing ? "Removing…" : "Remove"}</span>
            </button>

            <Link
              href={`/works/${product.slug}`}
              className="inline-flex min-h-[44px] items-center gap-1.5 text-[13px] font-medium text-[#103F38] underline-offset-4 transition-colors hover:text-[#185349] hover:underline"
            >
              <span>View artwork</span>
              <Icon name="arrowUpRight" className="h-[15px] w-[15px] shrink-0" />
            </Link>
          </div>
        </div>
      </div>
    </li>
  );
}

export function CartView() {
  const ui = useUi();
  const router = useRouter();
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [retrying, setRetrying] = useState(false);
  const [payingBalance, setPayingBalance] = useState(false);
  const [walletModalOpen, setWalletModalOpen] = useState(false);
  const [payError, setPayError] = useState("");
  const [unselectedIds, setUnselectedIds] = useState<Set<string>>(() => new Set());
  const emptyHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const toolbarRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    ui.refreshCart().catch(() => undefined);
    ui.refreshBalance().catch(() => undefined);
  }, [ui.refreshCart, ui.refreshBalance]);

  if (ui.cartStatus === "loading") {
    return <CartLoadingState />;
  }

  if (ui.cartStatus === "error") {
    return (
      <CartErrorState
        retrying={retrying}
        onRetry={async () => {
          setRetrying(true);
          try {
            await ui.refreshCart();
          } catch {
            // error state remains visible
          } finally {
            setRetrying(false);
          }
        }}
      />
    );
  }

  const items = ui.cartItems;
  const totalCount = ui.cartCount;

  if (items.length === 0) {
    return (
      <div>
        <ShoppingBagHeader isEmpty />
        <EmptyCartState headingRef={emptyHeadingRef} />
      </div>
    );
  }

  const selectedItems = items.filter((item) => !unselectedIds.has(item.id));
  const allSelected = items.length > 0 && selectedItems.length === items.length;
  const hasUnpriced = selectedItems.some((item) => item.product.priceCents == null);
  const hasUnavailable = selectedItems.some((item) => !item.product.purchasable);
  const subtotalCents = selectedItems.reduce((sum, item) => sum + (item.product.priceCents || 0) * item.quantity, 0);
  const canPayWithBalance =
    selectedItems.length > 0 && !hasUnpriced && !hasUnavailable && subtotalCents > 0 && ui.balanceCents >= subtotalCents;
  const balanceShortfallCents = Math.max(0, subtotalCents - ui.balanceCents);

  function toggleSelectAll() {
    setPayError("");
    if (allSelected) {
      setUnselectedIds(new Set(items.map((item) => item.id)));
    } else {
      setUnselectedIds(new Set());
    }
  }

  function toggleSelectItem(itemId: string) {
    setPayError("");
    setUnselectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(itemId)) next.delete(itemId);
      else next.add(itemId);
      return next;
    });
  }

  async function handlePayWithBalance() {
    if (!ui.requireAuth("pay using your account balance")) return;
    if (selectedItems.length === 0) {
      setPayError("Select at least one artwork to purchase.");
      return;
    }
    if (!canPayWithBalance) {
      setPayError(`Insufficient account balance. You need ${formatUsd(balanceShortfallCents)} more.`);
      return;
    }
    setPayError("");
    setPayingBalance(true);
    try {
      const res = await fetch("/api/payments/balance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fromCart: true,
          itemIds: selectedItems.map((item) => item.id),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPayError(data.error || "Could not complete purchase with account balance.");
        return;
      }
      await Promise.all([ui.refreshCart(), ui.refreshBalance()]);
      ui.setNotice(
        `Purchase completed. Remaining balance: ${formatUsd(data.balanceAfterCents)}.`,
        "normal",
      );
      router.push(`/checkout/confirmation/${data.reference}`);
    } catch {
      setPayError("Could not complete purchase. Please try again.");
    } finally {
      setPayingBalance(false);
    }
  }

  function handlePayWithWallet() {
    if (!ui.requireAuth("pay with a cryptocurrency wallet")) return;
    setWalletModalOpen(true);
  }

  async function handleRemove(item: CartLine) {
    setRemovingId(item.id);
    const wasLast = items.length === 1;
    try {
      await ui.removeFromCart(item.id);
      router.refresh();
      requestAnimationFrame(() => {
        if (wasLast) {
          emptyHeadingRef.current?.focus();
        } else {
          toolbarRef.current?.focus();
        }
      });
    } catch {
      ui.setNotice("Unable to update your shopping bag. Please try again.", "error");
    } finally {
      setRemovingId(null);
    }
  }

  async function handleQuantityChange(itemId: string, quantity: number) {
    try {
      await ui.updateCartQuantity(itemId, quantity);
    } catch {
      ui.setNotice("Unable to update your shopping bag. Please try again.", "error");
    }
  }

  return (
    <div>
      <ShoppingBagHeader isEmpty={false} />

      <div
        ref={toolbarRef}
        tabIndex={-1}
        className="mb-6 flex flex-wrap items-center justify-between gap-3 border-y border-[#DEDAD4] py-4 text-[14px] focus:outline-none"
      >
        <div className="flex flex-wrap items-center gap-4">
          <label className="inline-flex cursor-pointer items-center gap-2.5 font-semibold text-[#171917]">
            <input
              type="checkbox"
              checked={allSelected}
              onChange={toggleSelectAll}
              className="h-5 w-5 cursor-pointer rounded border-[#DEDAD4] accent-[#103F38]"
            />
            <span>
              Select all ({selectedItems.length}/{items.length})
            </span>
          </label>
          <span className="text-[13px] text-[#62645F]">
            {totalCount} {totalCount === 1 ? "artwork" : "artworks"} in your bag
          </span>
        </div>
        <Link
          href="/works"
          className="inline-flex min-h-[44px] items-center gap-2 font-medium text-[#103F38] underline-offset-4 transition-colors hover:text-[#185349] hover:underline"
        >
          <span>Continue Exploring</span>
          <Icon name="arrowRight" className="h-4 w-4" />
        </Link>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1.85fr)_minmax(0,1fr)] xl:gap-8">
        <ul className="space-y-4" aria-label="Selected artworks">
          {items.map((item) => (
            <CartItemCard
              key={item.id}
              item={item}
              selected={!unselectedIds.has(item.id)}
              onToggleSelect={toggleSelectItem}
              removing={removingId === item.id}
              onRemove={handleRemove}
              onQuantityChange={handleQuantityChange}
            />
          ))}
        </ul>

        <aside aria-label="Order summary" className="w-full">
          <div className="flex flex-col gap-4 rounded-[16px] border border-[#DEDAD4] bg-[#FAF7F3] p-6 sm:p-7">
            <h2 className="font-serif text-[28px] font-medium leading-[1.2] text-[#171917]">
              Order Summary
            </h2>

            <hr className="border-[#DEDAD4]" />

            <dl className="space-y-3.5 text-[14px]">
              <div className="flex items-center justify-between gap-4">
                <dt className="text-[#62645F]">Subtotal</dt>
                <dd className="text-right font-medium text-[#171917]">
                  {hasUnpriced ? "Price on request" : formatUsd(subtotalCents)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-[#62645F]">Shipping</dt>
                <dd className="text-right font-medium text-[#171917]">Calculated at checkout</dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-[#62645F]">Applicable taxes</dt>
                <dd className="text-right font-medium text-[#171917]">Calculated at checkout</dd>
              </div>
            </dl>

            <hr className="border-[#DEDAD4]" />

            <div className="flex items-baseline justify-between gap-4 pt-0.5">
              <span className="text-[14px] font-semibold text-[#171917]">
                Selected subtotal ({selectedItems.length})
              </span>
              <PriceDisplay cents={hasUnpriced ? null : subtotalCents} size="summary" />
            </div>

            <div className="flex items-center justify-between gap-3 rounded-[10px] border border-[#DEDAD4] bg-[#FCFAF7] px-3.5 py-2.5 text-[13px]">
              <span className="text-[#62645F]">
                Account balance:{" "}
                <strong className="text-[#171917]">{formatUsd(ui.balanceCents)}</strong>
              </span>
              <Link
                href="/account/balance"
                className="text-[12px] font-medium text-[#103F38] underline-offset-4 hover:underline"
              >
                Deposit funds →
              </Link>
            </div>

            {hasUnavailable ? (
              <div className="space-y-2 pt-1">
                <button
                  type="button"
                  disabled
                  className="inline-flex min-h-[50px] w-full cursor-not-allowed items-center justify-center rounded-[10px] bg-[#103F38]/40 px-5 text-[14px] font-semibold text-white"
                >
                  Pay with Balance
                </button>
                <p role="alert" className="text-center text-[12.5px] text-[#A33D36]">
                  Remove unavailable artworks before completing payment.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5 pt-1">
                <button
                  type="button"
                  disabled={payingBalance || !canPayWithBalance}
                  onClick={handlePayWithBalance}
                  className="inline-flex min-h-[50px] w-full items-center justify-center rounded-[10px] bg-[#103F38] px-5 text-[14px] font-semibold text-white transition-colors duration-150 hover:bg-[#185349] active:bg-[#0B302A] disabled:cursor-not-allowed disabled:bg-[#103F38]/35"
                >
                  {payingBalance ? "Processing…" : "Pay with Balance"}
                </button>

                <button
                  type="button"
                  disabled={selectedItems.length === 0}
                  onClick={handlePayWithWallet}
                  className="inline-flex min-h-[50px] w-full items-center justify-center rounded-[10px] border border-[#103F38] bg-white px-5 text-[14px] font-semibold text-[#103F38] transition-colors duration-150 hover:bg-[#E9EDE6]/60 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  Pay with Wallet
                </button>

                {selectedItems.length === 0 && (
                  <p className="text-center text-[12px] text-[#62645F]">
                    Select at least one artwork in your bag to purchase.
                  </p>
                )}

                {selectedItems.length > 0 && !hasUnpriced && !canPayWithBalance && subtotalCents > 0 && (
                  <p className="text-center text-[12px] leading-relaxed text-[#806331]">
                    Insufficient account balance ({formatUsd(balanceShortfallCents)} short).{" "}
                    <Link href="/account/balance" className="font-medium text-[#103F38] underline underline-offset-4">
                      Deposit funds
                    </Link>{" "}
                    or pay with a wallet.
                  </p>
                )}

                {payError && (
                  <p role="alert" className="text-center text-[12.5px] text-[#A33D36]">
                    {payError}
                  </p>
                )}
              </div>
            )}

            <p className="mt-1 flex items-center justify-center gap-2 text-center text-[12px] text-[#62645F]">
              <Icon name="lockKeyhole" className="h-[15px] w-[15px] shrink-0" />
              <span>Review all costs before payment.</span>
            </p>
          </div>

          <div className="mt-4 rounded-[12px] border border-[#DEDAD4] bg-[#EDE9E2] p-5">
            <div className="flex items-start gap-3">
              <Icon name="package" className="mt-0.5 h-[22px] w-[22px] shrink-0 text-[#103F38]" />
              <div className="min-w-0">
                <h3 className="text-[14px] font-semibold text-[#171917]">Shipping &amp; Delivery</h3>
                <p className="mt-1 text-[13px] leading-[1.65] text-[#62645F]">
                  Shipping arrangements and applicable taxes are confirmed before you pay.
                </p>
                <Link
                  href="/shipping"
                  className="mt-2 inline-block text-[13px] font-medium text-[#103F38] underline-offset-4 hover:underline"
                >
                  Shipping &amp; Delivery information
                </Link>
              </div>
            </div>
          </div>
        </aside>
      </div>

      <WalletConnectModal
        open={walletModalOpen}
        onClose={() => setWalletModalOpen(false)}
      />
    </div>
  );
}
