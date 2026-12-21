"use client";

import { useState } from "react";
import { pushAdminToast } from "@/components/admin/admin-alerts";

async function writeAddress(address: string) {
  try {
    await navigator.clipboard.writeText(address);
  } catch {
    const field = document.createElement("textarea");
    field.value = address;
    field.setAttribute("readonly", "");
    field.style.position = "fixed";
    field.style.top = "0";
    field.style.left = "0";
    field.style.opacity = "0";
    document.body.appendChild(field);
    field.focus();
    field.select();
    const copied = document.execCommand("copy");
    field.remove();
    if (!copied) throw new Error("copy failed");
  }
}

export function CopyAddressButton({ address }: { address: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await writeAddress(address);
      setCopied(true);
      pushAdminToast("Address copied.", "normal");
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      pushAdminToast("Could not copy the address.", "error");
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      aria-label={copied ? "Address copied" : "Copy receiving address"}
      title={copied ? "Copied" : "Copy address"}
      className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-sm border transition ${
        copied
          ? "border-teal/30 bg-teal/10 text-teal"
          : "border-line bg-card text-stone hover:border-teal hover:text-teal"
      }`}
    >
      {copied ? (
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-3.5 w-3.5" aria-hidden>
          <path d="M3.5 8.5L6.5 11.5L12.5 4.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ) : (
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-3.5 w-3.5" aria-hidden>
          <rect x="5.5" y="5.5" width="7.5" height="7.5" rx="1.2" />
          <path d="M10.5 5.5V3.8A1.3 1.3 0 009.2 2.5H3.8A1.3 1.3 0 002.5 3.8v5.4a1.3 1.3 0 001.3 1.3h1.7" />
        </svg>
      )}
    </button>
  );
}
