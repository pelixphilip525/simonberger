"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useUi } from "@/components/providers";
import type { BalanceDepositRow, BalanceTransactionRow } from "@/lib/account-balance";
import {
  guessCryptoIcon,
  resolveDepositMethods,
  type CryptoDepositMethod,
  type StudioWalletInput,
} from "@/lib/crypto-methods";
import { CryptoIcon } from "@/components/crypto-icon";
import { formatUsd, formatWhen } from "@/lib/utils";

export function AccountBalanceView({
  initialBalanceCents,
  initialDeposits,
  initialTransactions,
  wallets,
}: {
  initialBalanceCents: number;
  initialDeposits: BalanceDepositRow[];
  initialTransactions: BalanceTransactionRow[];
  wallets: StudioWalletInput[];
}) {
  const ui = useUi();
  const [balanceCents] = useState(initialBalanceCents);
  const [deposits, setDeposits] = useState<BalanceDepositRow[]>(initialDeposits);
  const [transactions] = useState<BalanceTransactionRow[]>(initialTransactions);

  const methods = useMemo(() => resolveDepositMethods(wallets), [wallets]);
  const [selectedMethodId, setSelectedMethodId] = useState<string>(methods[0]?.id || "eth");
  const [pickerOpen, setPickerOpen] = useState(false);
  const pickerRef = useRef<HTMLDivElement>(null);

  const [amountUsd, setAmountUsd] = useState("");
  const [txHash, setTxHash] = useState("");
  const [fromAddress, setFromAddress] = useState("");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  const selectedMethod: CryptoDepositMethod =
    methods.find((m) => m.id === selectedMethodId) || methods[0];

  useEffect(() => {
    function onOutsideClick(event: MouseEvent) {
      if (pickerRef.current && !pickerRef.current.contains(event.target as Node)) {
        setPickerOpen(false);
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setPickerOpen(false);
    }
    document.addEventListener("mousedown", onOutsideClick);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onOutsideClick);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  function copyAddress() {
    if (!selectedMethod?.address) return;
    navigator.clipboard.writeText(selectedMethod.address).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  }

  async function submitDeposit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!selectedMethod?.address) {
      setError(`No studio receiving address is configured for ${selectedMethod?.label} yet. Please select another crypto method or contact the studio.`);
      return;
    }
    const parsed = Number(amountUsd);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setError("Enter a deposit amount greater than $0.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/account/deposits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          walletId: selectedMethod.walletId || "",
          networkName: selectedMethod.networkName,
          tokenSymbol: selectedMethod.tokenSymbol,
          requestedUsd: parsed,
          txHash: txHash.trim(),
          fromAddress: fromAddress.trim(),
          note: note.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not submit deposit.");
        return;
      }
      setDeposits((prev) => [data.deposit, ...prev]);
      setAmountUsd("");
      setTxHash("");
      setFromAddress("");
      setNote("");
      ui.setNotice(
        "Deposit submitted. The studio has been notified and will credit the actual amount received.",
        "normal",
      );
    } catch {
      setError("Could not submit deposit. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* Current Balance Banner */}
      <section className="rounded-[16px] border border-[#DEDAD4] bg-[#FAF7F3] p-6 sm:p-7">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#62645F]">
          Available Account Balance
        </p>
        <p className="mt-2 font-serif text-[36px] font-medium leading-tight text-[#103F38]">
          {formatUsd(balanceCents)}
        </p>
        <p className="mt-2 max-w-2xl text-[13px] leading-relaxed text-[#62645F]">
          You can deposit any amount using a cryptocurrency wallet. Once the studio receives and verifies your transfer,
          your account will be credited with the exact USD amount received after any network or transaction fees.
        </p>
      </section>

      {/* Deposit Form */}
      <section className="rounded-[16px] border border-[#DEDAD4] bg-[#FAF7F3] p-6 sm:p-7">
        <h2 className="font-serif text-[24px] font-medium text-[#171917]">Deposit Funds via Crypto Wallet</h2>
        <p className="mt-1 text-[13px] text-[#62645F]">
          Choose any supported cryptocurrency & network below, send funds to the studio address, and notify the studio for immediate verification.
        </p>

        <form onSubmit={submitDeposit} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            {/* Custom Icon Crypto Method Selector */}
            <div className="grid gap-1.5 text-[13px] font-medium text-[#454945]" ref={pickerRef}>
              <span>Cryptocurrency &amp; network</span>
              <div className="relative">
                <button
                  type="button"
                  aria-haspopup="listbox"
                  aria-expanded={pickerOpen}
                  onClick={() => setPickerOpen((open) => !open)}
                  className="flex min-h-[46px] w-full items-center justify-between gap-3 rounded-[8px] border border-[#DEDAD4] bg-white px-3.5 py-2 text-left text-[14px] text-[#171917] transition hover:border-[#103F38] focus:border-[#103F38] focus:outline-none"
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <CryptoIcon coin={selectedMethod.icon} className="h-6 w-6 shrink-0" />
                    <span className="truncate font-medium">{selectedMethod.label}</span>
                    <span className="shrink-0 rounded bg-[#E9EDE6] px-1.5 py-0.5 text-[11px] font-medium text-[#103F38]">
                      {selectedMethod.networkBadge}
                    </span>
                  </span>
                  <svg
                    viewBox="0 0 20 20"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    className={`h-4 w-4 shrink-0 text-[#62645F] transition-transform ${pickerOpen ? "rotate-180" : ""}`}
                    aria-hidden
                  >
                    <path d="M5 7.5L10 12.5L15 7.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>

                {pickerOpen && (
                  <ul
                    role="listbox"
                    aria-label="Cryptocurrency sending method"
                    className="absolute left-0 right-0 z-30 mt-1.5 max-h-80 overflow-y-auto rounded-[10px] border border-[#DEDAD4] bg-white p-1.5 shadow-lg"
                  >
                    {methods.map((method) => {
                      const active = method.id === selectedMethod.id;
                      return (
                        <li key={method.id} role="option" aria-selected={active}>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedMethodId(method.id);
                              setPickerOpen(false);
                              setError("");
                            }}
                            className={`flex w-full items-center justify-between gap-2.5 rounded-[7px] px-2.5 py-2 text-left text-[13.5px] transition ${
                              active
                                ? "bg-[#E9EDE6] text-[#103F38]"
                                : "text-[#171917] hover:bg-[#FAF7F3]"
                            }`}
                          >
                            <span className="flex min-w-0 items-center gap-2.5">
                              <CryptoIcon coin={method.icon} className="h-6 w-6 shrink-0" />
                              <span className="min-w-0">
                                <span className="block truncate font-medium">{method.label}</span>
                                <span className="block truncate text-[11.5px] text-[#62645F]">
                                  {method.tokenSymbol} · {method.networkName}
                                </span>
                              </span>
                            </span>
                            <span className="flex shrink-0 items-center gap-1.5">
                              <span className="rounded border border-[#DEDAD4] bg-white px-1.5 py-0.5 text-[10.5px] font-medium text-[#62645F]">
                                {method.networkBadge}
                              </span>
                              {!method.address && (
                                <span className="text-[10.5px] text-[#806331]">On request</span>
                              )}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>

            <label className="grid gap-1.5 text-[13px] font-medium text-[#454945]">
              Amount sent (USD)
              <input
                type="number"
                min={1}
                step="0.01"
                required
                value={amountUsd}
                onChange={(e) => setAmountUsd(e.target.value)}
                placeholder="e.g. 1000"
                className="field min-h-[46px]"
              />
            </label>
          </div>

          {/* Selected Wallet Address Card */}
          {selectedMethod.address ? (
            <div className="rounded-[10px] border border-[#DEDAD4] bg-[#FCFAF7] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-[12px] font-medium uppercase tracking-[0.06em] text-[#62645F]">
                  <CryptoIcon coin={selectedMethod.icon} className="h-5 w-5 shrink-0" />
                  <span>
                    Send {selectedMethod.tokenSymbol} on {selectedMethod.networkName} to:
                  </span>
                </span>
                <button
                  type="button"
                  onClick={copyAddress}
                  className="rounded-md border border-[#DEDAD4] bg-white px-3 py-1 text-xs font-medium text-[#103F38] transition hover:border-[#103F38]"
                >
                  {copied ? "Copied" : "Copy address"}
                </button>
              </div>
              <p className="mt-2.5 break-all font-mono text-[13px] text-[#171917]">{selectedMethod.address}</p>
            </div>
          ) : (
            <div className="rounded-[10px] border border-[#DEDAD4] bg-[#F6EFE1] p-4 text-[13px] text-[#806331]">
              <div className="flex items-center gap-2 font-medium">
                <CryptoIcon coin={selectedMethod.icon} className="h-5 w-5 shrink-0" />
                <span>{selectedMethod.label} ({selectedMethod.networkName}) address not published yet</span>
              </div>
              <p className="mt-1 text-[12.5px]">
                The studio has not added a receiving address for {selectedMethod.networkName} yet. Please select another
                available network above or contact the studio to request a {selectedMethod.tokenSymbol} deposit address.
              </p>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-1.5 text-[13px] font-medium text-[#454945]">
              Transaction hash
              <input
                type="text"
                required
                value={txHash}
                onChange={(e) => setTxHash(e.target.value)}
                placeholder="Paste transaction hash after sending"
                className="field"
              />
            </label>

            <label className="grid gap-1.5 text-[13px] font-medium text-[#454945]">
              Your wallet address (optional)
              <input
                type="text"
                value={fromAddress}
                onChange={(e) => setFromAddress(e.target.value)}
                placeholder="Your sending wallet address"
                className="field"
              />
            </label>
          </div>

          <label className="grid gap-1.5 text-[13px] font-medium text-[#454945]">
            Note (optional)
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Any reference note for the studio"
              className="field"
            />
          </label>

          {error && <p className="text-sm text-[#A33D36]">{error}</p>}

          <button
            type="submit"
            disabled={submitting || !selectedMethod.address}
            className="inline-flex min-h-[46px] items-center justify-center rounded-[10px] bg-[#103F38] px-6 text-[14px] font-semibold text-white transition hover:bg-[#185349] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? "Submitting…" : "Notify Studio of Deposit"}
          </button>
        </form>
      </section>

      {/* Deposit History */}
      <section className="rounded-[16px] border border-[#DEDAD4] bg-[#FAF7F3] p-6 sm:p-7">
        <h2 className="font-serif text-[22px] font-medium text-[#171917]">Deposit Requests</h2>
        {deposits.length === 0 ? (
          <p className="mt-3 text-[13px] text-[#62645F]">No deposits submitted yet.</p>
        ) : (
          <ul className="mt-4 divide-y divide-[#DEDAD4]">
            {deposits.map((dep) => (
              <li key={dep.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5 text-[13px]">
                <div className="flex min-w-0 items-start gap-3">
                  <CryptoIcon
                    coin={guessCryptoIcon(dep.tokenSymbol, dep.networkName, "")}
                    className="mt-0.5 h-6 w-6 shrink-0"
                  />
                  <div className="min-w-0 space-y-0.5">
                    <p className="font-medium text-[#171917]">
                      Sent {formatUsd(dep.requestedCents)} · {dep.tokenSymbol} ({dep.networkName})
                    </p>
                    <p className="text-xs text-[#62645F]">{formatWhen(dep.createdAt, true)}</p>
                    {dep.creditedCents != null && (
                      <p className="text-xs font-medium text-[#103F38]">
                        Credited after fees: {formatUsd(dep.creditedCents)}
                      </p>
                    )}
                    {dep.adminNote && <p className="text-xs text-[#62645F]">Studio: {dep.adminNote}</p>}
                  </div>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.06em] ${
                    dep.status === "CREDITED"
                      ? "bg-[#E9EDE6] text-[#103F38]"
                      : dep.status === "REJECTED"
                        ? "bg-rose-50 text-rose-800"
                        : "bg-[#F6EFE1] text-[#806331]"
                  }`}
                >
                  {dep.status === "PENDING" ? "Pending verification" : dep.status}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Balance Transactions */}
      {transactions.length > 0 && (
        <section className="rounded-[16px] border border-[#DEDAD4] bg-[#FAF7F3] p-6 sm:p-7">
          <h2 className="font-serif text-[22px] font-medium text-[#171917]">Balance History</h2>
          <ul className="mt-4 divide-y divide-[#DEDAD4]">
            {transactions.map((tx) => (
              <li key={tx.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-[13px]">
                <div>
                  <p className="font-medium text-[#171917]">{tx.description || tx.type}</p>
                  <p className="text-xs text-[#62645F]">{formatWhen(tx.createdAt, true)}</p>
                </div>
                <div className="text-right">
                  <p className={tx.amountCents >= 0 ? "font-semibold text-[#103F38]" : "font-semibold text-[#171917]"}>
                    {tx.amountCents >= 0 ? `+${formatUsd(tx.amountCents)}` : `−${formatUsd(Math.abs(tx.amountCents))}`}
                  </p>
                  <p className="text-xs text-[#62645F]">Balance: {formatUsd(tx.balanceAfterCents)}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
