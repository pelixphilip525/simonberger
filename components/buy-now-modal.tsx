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
  const [payingBalance, setPayingBalance] = useState(false);
  const [error, setError] = useState("");
  const [walletOpen, setWalletOpen] = useState(false);
  const [step, setStep] = useState<"address" | "pay">("address");

  const selectedSaved = useMemo(
    () => addresses.find((a) => a.id === addressId) || null,
    [addresses, addressId],
  );

  const effectiveCountry = selectedSaved?.country || country;
  const totalCents = priceCents + (quote?.shippingCents || 0);
  const balanceShort = ui.balanceCents < totalCents;
  const needsMore = Math.max(0, totalCents - ui.balanceCents);
  const productLine = `${title} · ${formatUsd(priceCents)}`;

  useEffect(() => {
    if (!open) return;
    setStep("address");
    setError("");
    setQuote(null);
    setPayingBalance(false);
    setWalletOpen(false);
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
    setError("");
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
      setError(
        quoting
          ? "Shipping is still calculating. Please wait a moment."
          : "Select a country so shipping can be calculated.",
      );
      return;
    }
    setStep("pay");
  }

  async function payWithAccountBalance() {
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
    setPayingBalance(true);
    try {
      const res = await fetch("/api/purchase", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId,
          address,
          payWithBalance: true,
          saveAddress: !selectedSaved && saveAddress,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Purchase could not be completed.");
      await ui.refreshBalance();
      await ui.refreshCart();
      onClose();
      ui.setNotice(`Purchase complete. Order ${data.reference} is paid.`, "normal");
      router.push(data.redirectTo || `/checkout/confirmation/${data.reference}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Purchase could not be completed.");
    } finally {
      setPayingBalance(false);
    }
  }

  function openWalletPicker() {
    setError("");
    if (!quote) {
      setError("Shipping is still calculating. Please wait a moment.");
      return;
    }
    // Open wallet selection immediately — no unpaid order, no reservation.
    setWalletOpen(true);
  }

  return (
    <>
      <Dialog
        open={open && !walletOpen}
        onClose={onClose}
        title={step === "address" ? "Delivery address" : "Choose payment method"}
        subtitle={productLine}
        className={`studio-dialog-panel--checkout${step === "pay" ? " studio-dialog-panel--checkout-pay" : ""}`}
      >
        <div className={`buy-checkout${step === "pay" ? " buy-checkout--pay" : ""}`}>
          <div className="buy-checkout__steps" aria-label="Checkout progress">
            <span className={`buy-checkout__step${step === "address" ? " is-active" : ""}`}>1. Address</span>
            <span aria-hidden>—</span>
            <span className={`buy-checkout__step${step === "pay" ? " is-active" : ""}`}>2. Payment</span>
          </div>

          {loadingAddresses ? (
            <p className="buy-checkout__muted">Loading your delivery details…</p>
          ) : step === "address" ? (
            <>
              <div className="buy-checkout__fields">
                <label className="buy-checkout__label">
                  Saved address
                  <select
                    className="buy-checkout__field"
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

                {!selectedSaved ? (
                  <>
                    <label className="buy-checkout__label">
                      Full name
                      <input
                        className="buy-checkout__field"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        autoComplete="name"
                        required
                      />
                    </label>
                    <label className="buy-checkout__label">
                      Address
                      <input
                        className="buy-checkout__field"
                        value={line1}
                        onChange={(e) => setLine1(e.target.value)}
                        autoComplete="address-line1"
                        required
                      />
                    </label>
                    <label className="buy-checkout__label">
                      Address line 2
                      <input
                        className="buy-checkout__field"
                        value={line2}
                        onChange={(e) => setLine2(e.target.value)}
                        autoComplete="address-line2"
                      />
                    </label>
                    <div className="buy-checkout__row buy-checkout__row--2">
                      <label className="buy-checkout__label">
                        City
                        <input
                          className="buy-checkout__field"
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          autoComplete="address-level2"
                          required
                        />
                      </label>
                      <label className="buy-checkout__label">
                        Region / state
                        <input
                          className="buy-checkout__field"
                          value={region}
                          onChange={(e) => setRegion(e.target.value)}
                          autoComplete="address-level1"
                        />
                      </label>
                    </div>
                    <div className="buy-checkout__row buy-checkout__row--2">
                      <label className="buy-checkout__label">
                        Postal code
                        <input
                          className="buy-checkout__field"
                          value={postal}
                          onChange={(e) => setPostal(e.target.value)}
                          autoComplete="postal-code"
                        />
                      </label>
                      <label className="buy-checkout__label">
                        Country
                        <select
                          className="buy-checkout__field"
                          value={country}
                          onChange={(e) => {
                            setCountry(e.target.value);
                            setError("");
                          }}
                          autoComplete="country"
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
                    </div>
                    <label className="buy-checkout__label">
                      Phone
                      <input
                        className="buy-checkout__field"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        autoComplete="tel"
                      />
                    </label>
                    <label className="buy-checkout__check">
                      <input
                        type="checkbox"
                        checked={saveAddress}
                        onChange={(e) => setSaveAddress(e.target.checked)}
                      />
                      Save this address to my profile
                    </label>
                  </>
                ) : (
                  <div className="buy-checkout__saved">
                    <p className="buy-checkout__saved-name">{selectedSaved.fullName}</p>
                    <p>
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
              </div>

              <div className="buy-checkout__summary">
                <div className="buy-checkout__line">
                  <span>Artwork</span>
                  <span className="buy-checkout__line-value">{formatUsd(priceCents)}</span>
                </div>
                <div className="buy-checkout__line">
                  <span>Shipping from Switzerland</span>
                  <span className="buy-checkout__line-value">
                    {quoting ? "…" : quote ? formatUsd(quote.shippingCents) : "—"}
                  </span>
                </div>
              </div>

              {error && (
                <p className="buy-checkout__error" role="alert">
                  {error}
                </p>
              )}

              <div className="buy-checkout__actions">
                <button
                  type="button"
                  className="buy-checkout__btn buy-checkout__btn--primary"
                  disabled={quoting || !effectiveCountry}
                  onClick={goToPayment}
                >
                  Continue to payment
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="buy-checkout__summary">
                <div className="buy-checkout__line">
                  <span>Artwork</span>
                  <span className="buy-checkout__line-value">{formatUsd(priceCents)}</span>
                </div>
                <div className="buy-checkout__line">
                  <span>Shipping{quote ? ` · ${quote.zoneLabel}` : ""}</span>
                  <span className="buy-checkout__line-value">
                    {quote ? formatUsd(quote.shippingCents) : "—"}
                  </span>
                </div>
                <div className="buy-checkout__total">
                  <span className="buy-checkout__total-label">Total due</span>
                  <span className="buy-checkout__total-value">{formatUsd(totalCents)}</span>
                </div>
              </div>

              <div className="buy-checkout__balance">
                <div className="buy-checkout__balance-row">
                  <span>Account balance</span>
                  <span className="buy-checkout__balance-value">{formatUsd(ui.balanceCents)}</span>
                </div>
                {balanceShort && (
                  <p className="buy-checkout__balance-note">
                    You need {formatUsd(needsMore)} more.{" "}
                    <a href="/account/balance">Deposit funds →</a>
                  </p>
                )}
              </div>

              {error && (
                <p className="buy-checkout__error" role="alert">
                  {error}
                </p>
              )}

              <div className="buy-checkout__actions">
                <button
                  type="button"
                  className="buy-checkout__btn buy-checkout__btn--primary"
                  disabled={payingBalance || !quote || balanceShort}
                  onClick={payWithAccountBalance}
                >
                  {payingBalance ? "Processing…" : "Pay with Account Balance"}
                </button>
                <button
                  type="button"
                  className="buy-checkout__btn buy-checkout__btn--outline"
                  disabled={payingBalance || !quote}
                  onClick={openWalletPicker}
                >
                  Pay with Crypto Wallet
                </button>
              </div>

              <button
                type="button"
                className="buy-checkout__back"
                disabled={payingBalance}
                onClick={() => {
                  setError("");
                  setStep("address");
                }}
              >
                ← Back to address
              </button>
            </>
          )}
        </div>
      </Dialog>

      <WalletConnectModal open={walletOpen} onClose={() => setWalletOpen(false)} />
    </>
  );
}
