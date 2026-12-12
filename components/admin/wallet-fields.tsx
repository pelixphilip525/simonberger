"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CryptoIcon } from "@/components/crypto-icon";
import {
  ADDRESS_FORMAT_INFO,
  CRYPTO_OPTIONS,
  findCryptoOption,
  isValidAddressFormat,
  type CryptoOption,
} from "@/lib/crypto-methods";

/**
 * Inputs for a receiving wallet: a custom icon picker for the deposit option
 * (crypto + network) and its receiving address.
 * Rendered inside the server-side wallets form, so values post via form fields.
 */
export function WalletFields({
  defaultOptionKey,
  defaultAddress,
  takenOptionKeys,
}: {
  defaultOptionKey: string;
  defaultAddress: string;
  /** Options that already have a wallet, so each option gets exactly one address. */
  takenOptionKeys: string[];
}) {
  const [optionKey, setOptionKey] = useState(defaultOptionKey);
  const [address, setAddress] = useState(defaultAddress);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const pickerRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const option = findCryptoOption(optionKey);
  const taken = useMemo(() => new Set(takenOptionKeys), [takenOptionKeys]);

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const byNetwork = new Map<string, CryptoOption[]>();
    for (const item of CRYPTO_OPTIONS) {
      if (
        q &&
        !`${item.label} ${item.tokenSymbol} ${item.networkName} ${item.networkBadge}`
          .toLowerCase()
          .includes(q)
      ) {
        continue;
      }
      const list = byNetwork.get(item.networkName) ?? [];
      list.push(item);
      byNetwork.set(item.networkName, list);
    }
    return Array.from(byNetwork.entries());
  }, [query]);

  useEffect(() => {
    function onOutsideClick(event: MouseEvent) {
      if (pickerRef.current && !pickerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onOutsideClick);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onOutsideClick);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  useEffect(() => {
    if (open) {
      requestAnimationFrame(() => searchRef.current?.focus());
    } else {
      setQuery("");
    }
  }, [open]);

  const format = option ? ADDRESS_FORMAT_INFO[option.addressFormat] : null;
  const trimmed = address.trim();
  const looksWrong = !!option && trimmed.length > 0 && !isValidAddressFormat(option.addressFormat, trimmed);

  return (
    <>
      <input type="hidden" name="option" value={optionKey} />

      <div className="grid gap-1.5" ref={pickerRef}>
        <span className="label">Deposit option (crypto &amp; network)</span>
        <div className="relative">
          <button
            type="button"
            aria-haspopup="listbox"
            aria-expanded={open}
            onClick={() => setOpen((prev) => !prev)}
            className={`flex min-h-[50px] w-full items-center justify-between gap-3 rounded-[10px] border bg-white px-3.5 py-2.5 text-left transition focus:outline-none ${
              open
                ? "border-[#103F38] ring-2 ring-[#103F38]/10"
                : "border-[#DEDAD4] hover:border-[#103F38]/60"
            }`}
          >
            {option ? (
              <span className="flex min-w-0 items-center gap-3">
                <CryptoIcon coin={option.icon} className="h-7 w-7 shrink-0" />
                <span className="min-w-0">
                  <span className="block truncate text-[14px] font-medium text-[#171917]">{option.label}</span>
                  <span className="block truncate text-[12px] text-[#62645F]">
                    {option.tokenSymbol} · {option.networkName}
                  </span>
                </span>
              </span>
            ) : (
              <span className="text-[14px] text-[#62645F]">Choose a cryptocurrency and network…</span>
            )}

            <span className="flex shrink-0 items-center gap-2">
              {option && (
                <span className="rounded-md bg-[#E9EDE6] px-2 py-0.5 text-[11px] font-semibold text-[#103F38]">
                  {option.networkBadge}
                </span>
              )}
              <svg
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                className={`h-4 w-4 text-[#62645F] transition-transform duration-150 ${open ? "rotate-180" : ""}`}
                aria-hidden
              >
                <path d="M5 7.5L10 12.5L15 7.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
          </button>

          {open && (
            <div className="absolute left-0 right-0 z-40 mt-2 overflow-hidden rounded-[12px] border border-[#DEDAD4] bg-white shadow-[0_14px_36px_rgba(23,25,23,0.12)]">
              <div className="border-b border-[#ECE8E2] bg-[#FAF7F3] p-2.5">
                <input
                  ref={searchRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search coin or network (e.g. USDT, Tron, Solana)…"
                  className="w-full rounded-[8px] border border-[#DEDAD4] bg-white px-3 py-2 text-[13px] text-[#171917] placeholder:text-[#8A8C86] focus:border-[#103F38] focus:outline-none"
                />
              </div>

              <div
                role="listbox"
                aria-label="Deposit options"
                className="max-h-80 overflow-y-auto p-1.5"
              >
                {groups.length === 0 ? (
                  <p className="px-3 py-6 text-center text-[13px] text-[#62645F]">
                    No matching cryptocurrency or network.
                  </p>
                ) : (
                  groups.map(([network, items]) => (
                    <div key={network} className="py-1 first:pt-0.5">
                      <div className="px-2.5 pb-1 pt-1.5 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[#8A8C86]">
                        {network}
                      </div>
                      <ul className="space-y-0.5">
                        {items.map((item) => {
                          const isSelected = item.key === optionKey;
                          const isTaken = taken.has(item.key);
                          return (
                            <li key={item.key} role="option" aria-selected={isSelected} aria-disabled={isTaken}>
                              <button
                                type="button"
                                disabled={isTaken}
                                onClick={() => {
                                  setOptionKey(item.key);
                                  setOpen(false);
                                }}
                                className={`flex w-full items-center justify-between gap-3 rounded-[8px] px-2.5 py-2 text-left transition ${
                                  isTaken
                                    ? "cursor-not-allowed opacity-55"
                                    : isSelected
                                      ? "bg-[#E9EDE6] text-[#103F38]"
                                      : "text-[#171917] hover:bg-[#FAF7F3]"
                                }`}
                              >
                                <span className="flex min-w-0 items-center gap-2.5">
                                  <CryptoIcon coin={item.icon} className="h-6 w-6 shrink-0" />
                                  <span className="min-w-0">
                                    <span className="block truncate text-[13.5px] font-medium">{item.label}</span>
                                    <span className="block truncate text-[11.5px] text-[#62645F]">
                                      {item.tokenSymbol} · {item.networkName}
                                    </span>
                                  </span>
                                </span>

                                <span className="flex shrink-0 items-center gap-1.5">
                                  <span className="rounded border border-[#DEDAD4] bg-white px-1.5 py-0.5 text-[10.5px] font-medium text-[#62645F]">
                                    {item.networkBadge}
                                  </span>
                                  {isTaken ? (
                                    <span className="rounded bg-[#F3EFE8] px-1.5 py-0.5 text-[10.5px] font-medium text-[#62645F]">
                                      Added
                                    </span>
                                  ) : isSelected ? (
                                    <svg
                                      viewBox="0 0 20 20"
                                      fill="none"
                                      stroke="currentColor"
                                      strokeWidth="2.2"
                                      className="h-4 w-4 text-[#103F38]"
                                      aria-hidden
                                    >
                                      <path d="M4.5 10.5L8 14L15.5 6.5" strokeLinecap="round" strokeLinejoin="round" />
                                    </svg>
                                  ) : null}
                                </span>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      <label className="grid gap-1.5">
        <span className="label">Receiving address</span>
        <input
          className="field font-mono text-[13px]"
          name="address"
          required
          value={address}
          onChange={(event) => setAddress(event.target.value)}
          placeholder={format?.placeholder ?? "Paste your receiving wallet address"}
          autoComplete="off"
          spellCheck={false}
        />
        <span className={`text-xs ${looksWrong ? "text-[#A33D36]" : "text-stone"}`}>
          {looksWrong
            ? `This does not look like a ${option?.networkName} address. ${format?.hint}.`
            : format
              ? `${format.hint}.`
              : "Choose an option above to see the expected address format."}
        </span>
      </label>
    </>
  );
}
