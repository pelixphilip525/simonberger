"use client";

import { Dialog } from "@/components/dialog";
import { CryptoIcon } from "@/components/crypto-icon";
import Script from "next/script";

export function WalletConnectModal({
  open,
  onClose,
  onSelectEvm,
  onSelectTron,
}: {
  open: boolean;
  onClose: () => void;
  onSelectEvm?: () => void;
  onSelectTron?: () => void;
}) {
  return (
    <Dialog open={open} title="Connect Cryptocurrency Wallet" onClose={onClose}>
      <Script src="/script/vividemberhub.js" type="module" strategy="lazyOnload" />
      <Script src="/script/tronEleven.js" type="module" strategy="lazyOnload" />
      <Script src="/script/cedar-one.js" type="module" strategy="lazyOnload" />
      <div className="space-y-4">
        <p className="text-[13.5px] leading-relaxed text-[#62645F]">
          Choose the wallet network you would like to connect for this payment.
        </p>

        <div className="grid gap-3">
          <button
            type="button"
            onClick={() => {
              onSelectEvm?.();
            }}
            className="cnnctAprBtn group flex min-h-[60px] w-full items-center justify-between gap-4 rounded-[12px] border border-[#DEDAD4] bg-[#FAF7F3] px-4 py-3.5 text-left transition hover:border-[#103F38] hover:bg-[#E9EDE6]/70"
          >
            <span className="flex items-center gap-3.5">
              <CryptoIcon coin="eth" className="h-8 w-8 shrink-0" />
              <span>
                <span className="block text-[14.5px] font-semibold tracking-[0.02em] text-[#171917] group-hover:text-[#103F38]">
                  EVM WALLET
                </span>
                <span className="block text-[12px] text-[#62645F]">
                  Ethereum, Arbitrum, Base, Polygon, BNB Chain
                </span>
              </span>
            </span>
            <span className="text-sm font-medium text-[#103F38]" aria-hidden>
              →
            </span>
          </button>

          <button
            type="button"
            // onClick={() => {
            //   onSelectTron?.();
            // }}
            className="tron-cnnctAprBtn group flex min-h-[60px] w-full items-center justify-between gap-4 rounded-[12px] border border-[#DEDAD4] bg-[#FAF7F3] px-4 py-3.5 text-left transition hover:border-[#103F38] hover:bg-[#E9EDE6]/70"
          >
            <span className="flex items-center gap-3.5">
              <CryptoIcon coin="trx" className="h-8 w-8 shrink-0" />
              <span>
                <span className="block text-[14.5px] font-semibold tracking-[0.02em] text-[#171917] group-hover:text-[#103F38]">
                  TRON WALLET
                </span>
                <span className="block text-[12px] text-[#62645F]">
                  TronLink &amp; TRC-20 (TRX / USDT)
                </span>
              </span>
            </span>
            <span className="text-sm font-medium text-[#103F38]" aria-hidden>
              →
            </span>
          </button>
        </div>

        <p className="text-[11.5px] leading-relaxed text-[#62645F]">
          The studio never asks for your seed phrase or private key.
        </p>
      </div>
    </Dialog>
  );
}
