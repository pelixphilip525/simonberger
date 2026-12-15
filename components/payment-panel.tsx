"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useUi } from "@/components/providers";
import { WalletConnectModal } from "@/components/wallet-connect-modal";
import { formatUsd } from "@/lib/utils";

export function PaymentPanel({
  orderId,
  commissionId,
  fromCart = false,
  itemIds,
  canPay,
  reason,
  amountCents,
  amountLabel,
  onPaid,
}: {
  orderId?: string;
  commissionId?: string;
  /** Pay selected shopping-bag lines with account balance / wallet. */
  fromCart?: boolean;
  itemIds?: string[];
  canPay: boolean;
  reason?: string;
  amountCents?: number | null;
  amountLabel?: string | null;
  /** Fired after a successful balance payment (wallet confirmations update via polling). */
  onPaid?: () => void;
}) {
  const ui = useUi();
  const router = useRouter();
  const [payingBalance, setPayingBalance] = useState(false);
  const [walletModalOpen, setWalletModalOpen] = useState(false);
  const [error, setError] = useState("");
  const [paidSuccess, setPaidSuccess] = useState(false);

  if (!canPay) {
    return (
      <p className="border border-[#DEDAD4] bg-white px-4 py-4 text-sm leading-relaxed text-[#62645F]">
        {reason || "Payment is not open yet."}
      </p>
    );
  }

  const requiredCents = typeof amountCents === "number" && amountCents > 0 ? amountCents : null;
  const hasEnoughBalance = requiredCents != null ? ui.balanceCents >= requiredCents : false;
  const shortfallCents = requiredCents != null ? Math.max(0, requiredCents - ui.balanceCents) : 0;

  async function payWithBalance() {
    if (!ui.requireAuth("pay using your account balance")) return;
    if (requiredCents == null) {
      setError("The payable amount is not confirmed yet.");
      return;
    }
    if (!hasEnoughBalance) {
      setError(`Insufficient account balance. You need ${formatUsd(shortfallCents)} more.`);
      return;
    }

    setError("");
    setPayingBalance(true);
    try {
      const res = await fetch("/api/payments/balance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: orderId || undefined,
          commissionId: commissionId || undefined,
          fromCart: fromCart || undefined,
          itemIds: fromCart ? itemIds : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not complete payment with account balance.");
        return;
      }
      setPaidSuccess(true);
      await ui.refreshBalance();
      if (fromCart) await ui.refreshCart().catch(() => undefined);
      ui.setNotice(
        data.reference
          ? `Payment completed for ${data.reference}. Remaining balance: ${formatUsd(data.balanceAfterCents)}.`
          : `Payment completed. Remaining balance: ${formatUsd(data.balanceAfterCents)}.`,
        "normal",
      );
      onPaid?.();
      if (fromCart && data.reference) {
        router.push(`/checkout/confirmation/${data.reference}`);
        return;
      }
      router.refresh();
    } catch {
      setError("Could not complete payment. Please try again.");
    } finally {
      setPayingBalance(false);
    }
  }

  function handleWalletPay() {
    // Wallet payment is available to guests — no site registration required.
    setError("");
    setWalletModalOpen(true);
  }

  if (paidSuccess) {
    return (
      <div className="rounded-[12px] border border-[#103F38]/30 bg-[#E9EDE6] px-4 py-4 text-sm text-[#103F38]">
        Payment completed using your account balance. Your remaining balance is{" "}
        <strong>{formatUsd(ui.balanceCents)}</strong>.
      </div>
    );
  }

  const signedIn = Boolean(ui.user);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-[#DEDAD4] bg-[#FCFAF7] px-4 py-3 text-[13px]">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          {signedIn ? (
            <span className="text-[#62645F]">
              Account balance: <strong className="text-[#171917]">{formatUsd(ui.balanceCents)}</strong>
            </span>
          ) : (
            <span className="text-[#62645F]">
              Guest checkout — pay with your crypto wallet, no account required.
            </span>
          )}
          {(amountLabel || requiredCents != null) && (
            <span className="text-[#62645F]">
              Amount due:{" "}
              <strong className="text-[#103F38]">
                {amountLabel || (requiredCents != null ? formatUsd(requiredCents) : "")}
              </strong>
            </span>
          )}
        </div>
        {signedIn ? (
          <Link
            href="/account/balance"
            className="text-[12px] font-medium text-[#103F38] underline-offset-4 hover:underline"
          >
            Deposit funds →
          </Link>
        ) : null}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        {signedIn ? (
          <button
            type="button"
            disabled={payingBalance || !hasEnoughBalance}
            onClick={payWithBalance}
            className="inline-flex min-h-[48px] flex-1 items-center justify-center rounded-[10px] bg-[#103F38] px-5 text-[14px] font-semibold text-white transition hover:bg-[#185349] disabled:cursor-not-allowed disabled:bg-[#103F38]/35"
          >
            {payingBalance ? "Processing…" : "Pay with Account Balance"}
          </button>
        ) : null}

        <button
          type="button"
          onClick={handleWalletPay}
          className={`inline-flex min-h-[48px] flex-1 items-center justify-center rounded-[10px] px-5 text-[14px] font-semibold transition ${
            signedIn
              ? "border border-[#103F38] bg-white text-[#103F38] hover:bg-[#E9EDE6]/60"
              : "bg-[#103F38] text-white hover:bg-[#185349]"
          }`}
        >
          Pay with Wallet
        </button>
      </div>

      {signedIn && !hasEnoughBalance && requiredCents != null ? (
        <p className="text-[12.5px] leading-relaxed text-[#806331]">
          Your account balance is {formatUsd(shortfallCents)} short for this purchase.{" "}
          <Link href="/account/balance" className="font-medium text-[#103F38] underline underline-offset-4">
            Deposit funds via wallet
          </Link>{" "}
          or pay directly with your wallet — no further registration needed.
        </p>
      ) : null}

      {!signedIn ? (
        <p className="text-[12.5px] leading-relaxed text-[#62645F]">
          Connect a wallet to pay now. You can{" "}
          <button
            type="button"
            className="font-medium text-[#103F38] underline underline-offset-4"
            onClick={() => ui.requireAuth("use your account balance")}
          >
            sign in
          </button>{" "}
          later if you prefer to pay from an account balance.
        </p>
      ) : null}

      {error && <p className="text-sm text-[#A33D36]">{error}</p>}

      <WalletConnectModal
        open={walletModalOpen}
        onClose={() => setWalletModalOpen(false)}
      />
    </div>
  );
}
