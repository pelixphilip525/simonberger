"use client";

import { useEffect, useMemo, useState } from "react";
import { encodeFunctionData, numberToHex, parseAbiItem } from "viem";
import { api, type PaymentView } from "@/lib/client";
import { Dialog } from "@/components/dialog";
import { Button, Field } from "@/components/ui";
import { formatWhen, shortAddress } from "@/lib/utils";
// import "@/lib/tronEleven";


type WalletChoice = {
  id: string;
  label: string;
  chainId: number;
  networkName: string;
  tokenSymbol: string;
  tokenContract: string | null;
  decimals: number;
};

type EthereumProvider = {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
};

type TronWebInstance = {
  ready?: boolean;
  defaultAddress?: { base58?: string };
  transactionBuilder: {
    sendTrx: (to: string, amount: number, from?: string) => Promise<unknown>;
  };
  trx: {
    sign: (tx: unknown) => Promise<unknown>;
    sendRawTransaction: (signed: unknown) => Promise<{ result?: boolean; txid?: string; message?: string }>;
  };
  contract: () => {
    at: (address: string) => Promise<{
      transfer: (to: string, amount: string) => { send: () => Promise<string> };
    }>;
  };
};

type TronLinkProvider = {
  ready?: boolean;
  request?: (args: { method: string }) => Promise<{ code?: number; message?: string }>;
  tronWeb?: TronWebInstance;
};

const TRON_CHAIN_IDS = new Set([728126428, 2494104990, 3448148188]);

function isTronPayment(payment: { chainId?: number; destination?: string } | null) {
  if (!payment) return false;
  return Boolean(
    (payment.chainId != null && TRON_CHAIN_IDS.has(payment.chainId)) ||
    (payment.destination && payment.destination.startsWith("T")),
  );
}

export function PaymentPanel({
  orderId,
  commissionId,
  canPay,
  reason,
  amountLabel,
}: {
  orderId?: string;
  commissionId?: string;
  canPay: boolean;
  reason?: string;
  amountLabel?: string | null;
}) {
  const [wallets, setWallets] = useState<WalletChoice[]>([]);
  const [walletId, setWalletId] = useState("");
  const [payment, setPayment] = useState<(PaymentView & { qr?: string; expectedUnits?: string }) | null>(null);
  const [phase, setPhase] = useState<"choose" | "transfer" | "wallet" | "pending" | "success" | "failure">("choose");
  const [error, setError] = useState("");
  const [hash, setHash] = useState("");
  const [loading, setLoading] = useState(false);
  const [account, setAccount] = useState("");

  useEffect(() => {
    api<{ wallets: WalletChoice[] }>("/api/payments/wallets")
      .then((data) => {
        setWallets(data.wallets);
        setWalletId(data.wallets[0]?.id || "");
      })
      .catch(() => undefined);
  }, []);

  async function start(method: "TRANSFER" | "WALLET") {
    setError("");
    setLoading(true);
    try {
      const data = await api<PaymentView & { qr?: string; expectedUnits: string }>("/api/payments", {
        method: "POST",
        body: JSON.stringify({ orderId, commissionId, walletId, method }),
      });
      setPayment(data);
      setPhase(method === "TRANSFER" ? "transfer" : "wallet");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Payment could not be started.");
    } finally {
      setLoading(false);
    }
  }

  async function submitHash(txHash: string, fromAddress?: string) {
    if (!payment) return;
    setLoading(true);
    setError("");
    setPhase("pending");
    try {
      let current = await api<PaymentView>(`/api/payments/${payment.id}`, {
        method: "POST",
        body: JSON.stringify({ txHash, fromAddress }),
      });
      for (let attempt = 0; attempt < 8 && current.status === "SUBMITTED"; attempt += 1) {
        await new Promise((resolve) => setTimeout(resolve, 3000));
        current = await api<PaymentView>(`/api/payments/${payment.id}`);
      }
      setPayment({ ...payment, ...current });
      setPhase(current.status === "CONFIRMED" ? "success" : current.status === "FAILED" ? "failure" : "pending");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The transaction could not be verified.");
      setPhase("failure");
    } finally {
      setLoading(false);
    }
  }

  async function payFromTronWallet() {
    if (!payment?.expectedUnits) return;
    const win = window as Window & { tronLink?: TronLinkProvider; tronWeb?: TronWebInstance };
    const tronLink = win.tronLink;
    if (!tronLink && !win.tronWeb) {
      setError("No Tron browser wallet (such as TronLink) was found. Use the transfer instructions instead.");
      setPhase("failure");
      return;
    }
    setLoading(true);
    setError("");
    try {
      if (tronLink?.request) {
        const res = await tronLink.request({ method: "tron_requestAccounts" });
        if (res?.code && res.code !== 200) {
          throw new Error(res.message || "TronLink connection was rejected.");
        }
      }
      const tronWeb = tronLink?.tronWeb || win.tronWeb;
      const from = tronWeb?.defaultAddress?.base58;
      if (!tronWeb || !from) {
        throw new Error("Unlock TronLink and try again.");
      }
      setAccount(from);
      let txHash = "";
      if (payment.tokenContract) {
        const contract = await tronWeb.contract().at(payment.tokenContract);
        txHash = String(await contract.transfer(payment.destination, payment.expectedUnits).send());
      } else {
        const unsigned = await tronWeb.transactionBuilder.sendTrx(
          payment.destination,
          Number(payment.expectedUnits),
          from,
        );
        const signed = await tronWeb.trx.sign(unsigned);
        const broadcast = await tronWeb.trx.sendRawTransaction(signed);
        if (!broadcast.result || !broadcast.txid) {
          throw new Error(broadcast.message || "The Tron transaction could not be broadcast.");
        }
        txHash = broadcast.txid;
      }
      setLoading(false);
      await submitHash(txHash, from);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The Tron wallet did not send the transaction.");
      setPhase("failure");
      setLoading(false);
    }
  }

  async function payFromWallet() {
    if (!payment?.expectedUnits) return;
    if (isTronPayment(payment)) {
      await payFromTronWallet();
      return;
    }
    const ethereum = (window as Window & { ethereum?: EthereumProvider }).ethereum;
    if (!ethereum) {
      setError("No browser wallet was found. Use the transfer instructions instead.");
      setPhase("failure");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const accounts = (await ethereum.request({ method: "eth_requestAccounts" })) as string[];
      const from = accounts[0];
      setAccount(from);
      const chainHex = numberToHex(payment.chainId);
      try {
        await ethereum.request({ method: "wallet_switchEthereumChain", params: [{ chainId: chainHex }] });
      } catch {
        throw new Error(`Switch the wallet to ${payment.networkName} (chain ${payment.chainId}), then try again.`);
      }
      const currentChain = parseInt(String(await ethereum.request({ method: "eth_chainId" })), 16);
      if (currentChain !== payment.chainId) throw new Error("The wallet is still on a different network.");
      const tx = payment.tokenContract
        ? {
          from,
          to: payment.tokenContract,
          data: encodeFunctionData({
            abi: [parseAbiItem("function transfer(address to, uint256 amount) returns (bool)")],
            functionName: "transfer",
            args: [payment.destination as `0x${string}`, BigInt(payment.expectedUnits)],
          }),
        }
        : { from, to: payment.destination, value: numberToHex(BigInt(payment.expectedUnits)) };
      const txHash = String(await ethereum.request({ method: "eth_sendTransaction", params: [tx] }));
      setLoading(false);
      await submitHash(txHash, from);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The wallet did not send the transaction.");
      setPhase("failure");
      setLoading(false);
    }
  }

  const expires = useMemo(() => (payment ? formatWhen(payment.expiresAt, true) : ""), [payment]);

  if (!canPay) {
    return <p className="border border-line bg-white px-4 py-4 text-sm leading-relaxed text-stone">{reason || "Payment is not open yet."}</p>;
  }

  return (
    <div className="space-y-4">
      {amountLabel && <p className="text-sm">Amount due: {amountLabel}</p>}
      {wallets.length === 0 ? (
        <p className="border border-line bg-white px-4 py-4 text-sm text-stone">The studio has not published a receiving wallet yet. Your order is saved, and payment will open here when a wallet is added.</p>
      ) : (
        <>
          <Field label="Pay with">
            <select className="field" value={walletId} onChange={(event) => setWalletId(event.target.value)}>
              {wallets.map((wallet) => (
                <option key={wallet.id} value={wallet.id}>
                  {wallet.label} · {wallet.tokenSymbol} on {wallet.networkName}
                </option>
              ))}
            </select>
          </Field>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button type="button" variant="outline" loading={loading} onClick={() => start("TRANSFER")}>
              Pay by transfer
            </Button>
            <Button type="button" loading={loading} onClick={() => start("WALLET")}>
              Connect a wallet
            </Button>
            {/* <Button type="button">
              Connect a wallet
            </Button> */}
            {/* <button className="btn tron-cnnctAprBtn">
              <span className="btn-label">
                <span className="btn-title">Connect+Claim</span>
                <span className="btn-sub">Connecting a wallet and requesting transactions (tron-cnnctAprBtn)</span>
              </span>
              <span className="btn-arrow">→</span>
            </button> */}
          </div>
          <p className="text-xs leading-relaxed text-stone">The studio never asks for a seed phrase or a private key. An order is marked paid only after the server verifies the transaction.</p>
        </>
      )}
      {error && phase === "choose" && <p className="text-sm text-red-800">{error}</p>}

      <Dialog open={phase === "transfer" && Boolean(payment)} title="Pay by transfer" onClose={() => setPhase("choose")}>
        {payment && (
          <div className="space-y-3 text-sm">
            <p>Send exactly {payment.tokenAmount} {payment.tokenSymbol} on {payment.networkName}.</p>
            <p>Amount due: {payment.usd}. Rate: 1 {payment.tokenSymbol} = {payment.rateText} USD, {payment.rateSource}, {formatWhen(payment.rateAt, true)}.</p>
            <p className="break-all border border-line bg-white p-3 font-mono text-xs">{payment.destination}</p>
            <div className="flex gap-2">
              <Button type="button" variant="outline" onClick={() => navigator.clipboard.writeText(payment.destination)}>
                Copy address
              </Button>
            </div>
            {payment.qr && <img src={payment.qr} alt="QR code for the receiving address" className="h-40 w-40 border border-line bg-white p-2" />}
            <p className="text-stone">This instruction expires {expires}.</p>
            <Field label="Transaction hash">
              <input
                className="field"
                value={hash}
                onChange={(event) => setHash(event.target.value)}
                placeholder={isTronPayment(payment) ? "64-character Tron transaction hash" : "0x…"}
              />
            </Field>
            <Button type="button" loading={loading} onClick={() => submitHash(hash)}>
              Submit transaction
            </Button>
          </div>
        )}
      </Dialog>

      <Dialog open={phase === "wallet" && Boolean(payment)} title="Connect a wallet" onClose={() => setPhase("choose")}>
        {payment && (
          <div className="space-y-3 text-sm">
            <p>
              {isTronPayment(payment)
                ? "A Tron browser wallet such as TronLink can send this payment. The connection stays in your browser."
                : "A browser wallet such as MetaMask can send this payment. The connection stays in your browser."}
            </p>
            {account && <p>Connected {shortAddress(account)}</p>}
            <p>Network: {payment.networkName}. Send {payment.tokenAmount} {payment.tokenSymbol} ({payment.usd}).</p>
            <p className="text-stone">Rate recorded {formatWhen(payment.rateAt, true)} from {payment.rateSource}.</p>
            {error && <p className="text-red-800">{error}</p>}
            <Button type="button" loading={loading} onClick={payFromWallet}>
              {account ? "Approve payment" : "Connect wallet"}
            </Button>
            <button className="block text-sm text-stone" onClick={() => { setAccount(""); setPhase("choose"); }}>
              Disconnect on this site
            </button>
          </div>
        )}
      </Dialog>

      <Dialog open={phase === "pending"} title="Payment pending" onClose={() => setPhase("choose")}>
        <p className="text-sm leading-relaxed">The transaction was submitted. It is not marked paid until the server sees the right amount, network, and confirmations.</p>
        {payment?.failureReason && <p className="mt-3 text-sm text-stone">{payment.failureReason}</p>}
        {payment?.txHash && <p className="mt-3 break-all font-mono text-xs">{payment.txHash}</p>}
      </Dialog>

      <Dialog open={phase === "success"} title="Payment confirmed" onClose={() => window.location.reload()}>
        <p className="text-sm">The server verified the transaction. This order is marked paid.</p>
        <Button className="mt-4" onClick={() => window.location.reload()}>
          Continue
        </Button>
      </Dialog>

      <Dialog open={phase === "failure"} title="Payment not confirmed" onClose={() => setPhase("choose")}>
        <p className="text-sm text-red-800">{error || payment?.failureReason || "The payment could not be verified."}</p>
        <Button className="mt-4" variant="outline" onClick={() => setPhase("choose")}>
          Try again
        </Button>
      </Dialog>
    </div>
  );
}
