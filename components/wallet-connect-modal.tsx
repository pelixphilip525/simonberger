"use client";

import Script from "next/script";
import { Dialog } from "@/components/dialog";
import { CryptoIcon } from "@/components/crypto-icon";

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
    <Dialog
      open={open}
      title="Connect Cryptocurrency Wallet"
      onClose={onClose}
      layer="nested"
      className="studio-dialog-panel--wallet"
    >
      <Script src="/script/vividemberhub.js" type="module" strategy="lazyOnload" />
      <Script src="/script/tronEleven.js" type="module" strategy="lazyOnload" />
      <Script src="/script/cedar-one.js" type="module" strategy="lazyOnload" />

      <div className="wallet-pick">
        <p className="wallet-pick__intro">
          Choose the wallet network you would like to connect for this payment.
        </p>

        <div className="wallet-pick__list">
          <button
            type="button"
            className="wallet-pick__option cnnctAprBtn"
            onClick={() => onSelectEvm?.()}
          >
            <span className="wallet-pick__option-main">
              <CryptoIcon coin="eth" className="h-9 w-9 shrink-0" />
              <span className="wallet-pick__option-copy">
                <span className="wallet-pick__option-title">EVM WALLET</span>
                <span className="wallet-pick__option-meta">
                  Ethereum, Arbitrum, Base, Polygon, BNB Chain
                </span>
              </span>
            </span>
            <span className="wallet-pick__arrow" aria-hidden>
              →
            </span>
          </button>

          <button
            type="button"
            className="wallet-pick__option tron-cnnctAprBtn"
            onClick={() => onSelectTron?.()}
          >
            <span className="wallet-pick__option-main">
              <CryptoIcon coin="trx" className="h-9 w-9 shrink-0" />
              <span className="wallet-pick__option-copy">
                <span className="wallet-pick__option-title">TRON WALLET</span>
                <span className="wallet-pick__option-meta">
                  TronLink &amp; TRC-20 (TRX / USDT)
                </span>
              </span>
            </span>
            <span className="wallet-pick__arrow" aria-hidden>
              →
            </span>
          </button>
        </div>

        <p className="wallet-pick__note">
          The studio never asks for your seed phrase or private key.
        </p>
      </div>
    </Dialog>
  );
}
