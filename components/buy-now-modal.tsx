"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Dialog } from "@/components/dialog";
import { WalletConnectModal } from "@/components/wallet-connect-modal";
import { useUi } from "@/components/providers";
import { countries } from "@/lib/countries";
import { formatUsd } from "@/lib/utils";

type SavedAddress = {
  id: string;
  fullName: string;
  line1: string;
  line2: string | null;
  city: string;
  region: string | null;
  postal: string | null;
  country: string;
  phone: string | null;
  isDefault: boolean;
};

type ShippingQuote = {
  shippingCents: number;
  zoneLabel: string;
  label: string;
  estimatedWeightKg: number;
};

export function BuyNowModal({
  open,
  onClose,
  productId,
  title,
  priceCents,
}: {
  open: boolean;
  onClose: () => void;
  productId: string;
  title: string;
  priceCents: number;
}) {
  const ui = useUi();
  const router = useRouter();
  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [loadingAddresses, setLoadingAddresses] = useState(true);
  const [addressId, setAddressId] = useState("");
  const [fullName, setFullName] = useState(ui.user?.name || "");
  const [line1, setLine1] = useState("");
  const [line2, setLine2] = useState("");
  const [city, setCity] = useState("");
  const [region, setRegion] = useState("");
  const [postal, setPostal] = useState("");
  const [country, setCountry] = useState("");
  const [phone, setPhone] = useState(ui.user?.phone || "");
  const [saveAddress, setSaveAddress] = useState(true);
  const [quote, setQuote] = useState<ShippingQuote | null>(null);
  const [quoting, setQuoting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [walletOpen, setWalletOpen] = useState(false);
  const [pendingWalletOrder, setPendingWalletOrder] = useState<{
    reference: string;
    redirectTo: string;
  } | null>(null);
  /** Step 1 = delivery address, Step 2 = choose payment method. */
  const [step, setStep] = useState<"address" | "pay">("address");

  const selectedSaved = useMemo(
    () => addresses.find((a) => a.id === addressId) || null,
    [addresses, addressId],
  );

  const effectiveCountry = selectedSaved?.country || country;
  const totalCents = priceCents + (quote?.shippingCents || 0);
  const balanceShort = ui.balanceCents < totalCents;
  const needsMore = Math.max(0, totalCents - ui.balanceCents);

  useEffect(() => {
    if (!open) return;
    setStep("address");
    setError("");
    setQuote(null);
    setSubmitting(false);
    setWalletOpen(false);
    setPendingWalletOrder(null);
    setLoadingAddresses(true);
    fetch("/api/account/addresses")
      .then(async (res) => {
        if (!res.ok) return { addresses: [] as SavedAddress[] };
        return res.json();
      })
      .then((data) => {
        const list: SavedAddress[] = Array.isArray(data.addresses) ? data.addresses : [];
        setAddresses(list);
        const preferred = list.find((a) => a.isDefault) || list[0] || null;
        if (preferred) {
          setAddressId(preferred.id);
          // Always start on the address step so the collector confirms delivery first.
        } else {
          setAddressId("");
          setFullName(ui.user?.name || "");
          setPhone(ui.user?.phone || "");
        }
      })
      .catch(() => setAddresses([]))
      .finally(() => setLoadingAddresses(false));
    ui.refreshBalance().catch(() => undefined);
  }, [open, productId]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!open || !effectiveCountry || effectiveCountry.length !== 2) {
      setQuote(null);
      return;
    }
    let cancelled = false;
    setQuoting(true);
    fetch("/api/shipping/quote", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ country: effectiveCountry, productId }),
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Could not calculate shipping.");
        if (!cancelled) setQuote(data.quote);
      })
      .catch((err) => {
        if (!cancelled) {
          setQuote(null);
          setError(err instanceof Error ? err.message : "Could not calculate shipping.");
        }
      })
      .finally(() => {
        if (!cancelled) setQuoting(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, effectiveCountry, productId]);

  function buildAddress() {
    if (selectedSaved) {
      return {
        fullName: selectedSaved.fullName,
        line1: selectedSaved.line1,
        line2: selectedSaved.line2 || undefined,
        city: selectedSaved.city,
        region: selectedSaved.region || undefined,
        postal: selectedSaved.postal || undefined,
        country: selectedSaved.country,
        phone: selectedSaved.phone || phone || undefined,
      };
    }
    return {
      fullName: fullName.trim(),
      line1: line1.trim(),
      line2: line2.trim() || undefined,
      city: city.trim(),
      region: region.trim() || undefined,
      postal: postal.trim() || undefined,
      country: country.trim().toUpperCase(),
      phone: phone.trim() || undefined,
    };
  }

  function goToPayment() {
    setError("");
    const address = buildAddress();
    if (!address.fullName || !address.line1 || !address.city || !address.country) {
      setError("Enter your full delivery address before continuing.");
      return;
    }
    if (!quote) {
      setError("Shipping is still calculating. Please wait a moment.");
      return;
    }
    setStep("pay");
  }

  async function purchase(payWithBalance: boolean) {
    setError("");
    const address = buildAddress();
    if (!address.fullName || !address.line1 || !address.city || !address.country) {
      setError("Enter your full delivery address before continuing.");
      setStep("address");
      return;
    }
    if (!quote) {
      setError("Shipping is still calculating. Please wait a moment.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/purchase", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId,
          address,
          payWithBalance,
          saveAddress: !selectedSaved && saveAddress,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Purchase could not be completed.");
      await ui.refreshBalance();
      await ui.refreshCart();

      if (payWithBalance) {
        onClose();
        ui.setNotice(`Purchase complete. Order ${data.reference} is paid.`, "normal");
        router.push(data.redirectTo || `/checkout/confirmation/${data.reference}`);
        return;
      }

      // Wallet path: keep this dialog open, then open EVM / TRON connect modal.
      setPendingWalletOrder({
        reference: data.reference,
        redirectTo: data.redirectTo || `/checkout/confirmation/${data.reference}`,
      });
      setWalletOpen(true);
      ui.setNotice(`Order ${data.reference} created. Connect your wallet to continue.`, "normal");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Purchase could not be completed.");
    } finally {
      setSubmitting(false);
    }
  }

  function finishAfterWalletClose() {
    setWalletOpen(false);
    if (!pendingWalletOrder) return;
    const next = pendingWalletOrder.redirectTo;
    setPendingWalletOrder(null);
    onClose();
    router.push(next);
  }

  return (
    <>
      <Dialog
        open={open}
        onClose={onClose}
        wide
        title={step === "address" ? "Delivery address" : "Choose payment method"}
        subtitle={`${title} · ${formatUsd(priceCents)}`}
      >
        <div className="space-y-5">
          <div className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.08em] text-[#62645F]">
            <span className={step === "address" ? "text-[#103F38]" : ""}>1. Address</span>
            <span aria-hidden>→</span>
            <span className={step === "pay" ? "text-[#103F38]" : ""}>2. Payment</span>
          </div>

          {loadingAddresses ? (
            <p className="text-sm text-[#62645F]">Loading your delivery details…</p>
          ) : step === "address" ? (
            <>
              {addresses.length > 0 && (
                <label className="grid gap-1.5 text-[13px] font-medium text-[#454945]">
                  Saved address
                  <select
                    className="field"
                    value={addressId}
                    onChange={(e) => {
                      setAddressId(e.target.value);
                      setError("");
                    }}
                  >
                    <option value="">Enter a new address</option>
                    {addresses.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.fullName} — {a.line1}, {a.city}, {a.country}
                        {a.isDefault ? " (default)" : ""}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              {!selectedSaved && (
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="grid gap-1.5 text-[13px] font-medium text-[#454945] sm:col-span-2">
                    Full name
                    <input className="field" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
                  </label>
                  <label className="grid gap-1.5 text-[13px] font-medium text-[#454945] sm:col-span-2">
                    Address
                    <input className="field" value={line1} onChange={(e) => setLine1(e.target.value)} required />
                  </label>
                  <label className="grid gap-1.5 text-[13px] font-medium text-[#454945] sm:col-span-2">
                    Address line 2
                    <input className="field" value={line2} onChange={(e) => setLine2(e.target.value)} />
                  </label>
                  <label className="grid gap-1.5 text-[13px] font-medium text-[#454945]">
                    City
                    <input className="field" value={city} onChange={(e) => setCity(e.target.value)} required />
                  </label>
                  <label className="grid gap-1.5 text-[13px] font-medium text-[#454945]">
                    Region / state
                    <input className="field" value={region} onChange={(e) => setRegion(e.target.value)} />
                  </label>
                  <label className="grid gap-1.5 text-[13px] font-medium text-[#454945]">
                    Postal code
                    <input className="field" value={postal} onChange={(e) => setPostal(e.target.value)} />
                  </label>
                  <label className="grid gap-1.5 text-[13px] font-medium text-[#454945]">
                    Country
                    <select
                      className="field"
                      value={country}
                      onChange={(e) => {
                        setCountry(e.target.value);
                        setError("");
                      }}
                      required
                    >
                      <option value="">Select country</option>
                      {countries.map(([code, name]) => (
                        <option key={code} value={code}>
                          {name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="grid gap-1.5 text-[13px] font-medium text-[#454945] sm:col-span-2">
                    Phone
                    <input className="field" value={phone} onChange={(e) => setPhone(e.target.value)} />
                  </label>
                  <label className="flex items-center gap-2 text-[13px] text-[#454945] sm:col-span-2">
                    <input
                      type="checkbox"
                      checked={saveAddress}
                      onChange={(e) => setSaveAddress(e.target.checked)}
                    />
                    Save this address to my profile
                  </label>
                </div>
              )}

              {selectedSaved && (
                <div className="rounded-[12px] border border-[#DEDAD4] bg-[#FCFAF7] p-4 text-[13px] text-[#454945]">
                  <p className="font-medium text-[#171917]">{selectedSaved.fullName}</p>
                  <p className="mt-1">
                    {selectedSaved.line1}
                    {selectedSaved.line2 ? `, ${selectedSaved.line2}` : ""}
                  </p>
                  <p>
                    {selectedSaved.city}
                    {selectedSaved.region ? `, ${selectedSaved.region}` : ""}
                    {selectedSaved.postal ? ` ${selectedSaved.postal}` : ""}
                  </p>
                  <p>{selectedSaved.country}</p>
                </div>
              )}

              <div className="rounded-[12px] border border-[#DEDAD4] bg-[#FCFAF7] p-4 text-[13px]">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[#62645F]">Artwork</span>
                  <span className="font-medium text-[#171917]">{formatUsd(priceCents)}</span>
                </div>
                <div className="mt-2 flex items-center justify-between gap-3">
                  <span className="text-[#62645F]">
                    Shipping from Switzerland
                    {quote ? ` · ${quote.zoneLabel}` : ""}
                  </span>
                  <span className="font-medium text-[#171917]">
                    {quoting ? "Calculating…" : quote ? formatUsd(quote.shippingCents) : "—"}
                  </span>
                </div>
                <div className="mt-3 flex items-center justify-between gap-3 border-t border-[#DEDAD4] pt-3">
                  <span className="font-semibold text-[#171917]">Total</span>
                  <span className="font-serif text-[22px] font-medium text-[#103F38]">
                    {quote ? formatUsd(totalCents) : "—"}
                  </span>
                </div>
              </div>

              {error && <p className="text-sm text-[#A33D36]">{error}</p>}

              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={quoting || !effectiveCountry}
                  onClick={goToPayment}
                  className="inline-flex min-h-[46px] items-center justify-center rounded-[10px] bg-[#103F38] px-6 text-[14px] font-semibold text-white transition hover:bg-[#185349] disabled:opacity-50"
                >
                  Next — choose payment
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="rounded-[12px] border border-[#DEDAD4] bg-[#FCFAF7] p-4 text-[13px]">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[#62645F]">Artwork</span>
                  <span className="font-medium text-[#171917]">{formatUsd(priceCents)}</span>
                </div>
                <div className="mt-2 flex items-center justify-between gap-3">
                  <span className="text-[#62645F]">
                    Shipping{quote ? ` · ${quote.zoneLabel}` : ""}
                  </span>
                  <span className="font-medium text-[#171917]">
                    {quote ? formatUsd(quote.shippingCents) : "—"}
                  </span>
                </div>
                <div className="mt-3 flex items-center justify-between gap-3 border-t border-[#DEDAD4] pt-3">
                  <span className="font-semibold text-[#171917]">Total due</span>
                  <span className="font-serif text-[22px] font-medium text-[#103F38]">
                    {formatUsd(totalCents)}
                  </span>
                </div>
              </div>

              <div className="rounded-[12px] border border-[#DEDAD4] bg-[#FAF7F3] px-4 py-3 text-[13px]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[#62645F]">Account balance</span>
                  <span className="font-semibold text-[#103F38]">{formatUsd(ui.balanceCents)}</span>
                </div>
                {balanceShort && (
                  <p className="mt-1 text-[12px] text-[#806331]">
                    You need {formatUsd(needsMore)} more.{" "}
                    <a href="/account/balance" className="font-medium text-[#103F38] underline-offset-2 hover:underline">
                      Deposit funds →
                    </a>
                  </p>
                )}
              </div>

              {error && <p className="text-sm text-[#A33D36]">{error}</p>}

              <div className="grid gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  disabled={submitting || !quote || balanceShort}
                  onClick={() => purchase(true)}
                  className="inline-flex min-h-[48px] items-center justify-center rounded-[10px] bg-[#103F38] px-5 text-[14px] font-semibold text-white transition hover:bg-[#185349] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {submitting ? "Processing…" : "Pay with Account Balance"}
                </button>
                <button
                  type="button"
                  disabled={submitting || !quote}
                  onClick={() => purchase(false)}
                  className="inline-flex min-h-[48px] items-center justify-center rounded-[10px] border border-[#103F38] px-5 text-[14px] font-semibold text-[#103F38] transition hover:bg-[#E9EDE6] disabled:opacity-50"
                >
                  Pay with Crypto Wallet
                </button>
              </div>

              <button
                type="button"
                disabled={submitting}
                onClick={() => setStep("address")}
                className="text-[13px] font-medium text-[#62645F] underline-offset-2 hover:text-[#103F38] hover:underline"
              >
                ← Back to address
              </button>
            </>
          )}
        </div>
      </Dialog>

      <WalletConnectModal open={walletOpen} onClose={finishAfterWalletClose} />
    </>
  );
}
