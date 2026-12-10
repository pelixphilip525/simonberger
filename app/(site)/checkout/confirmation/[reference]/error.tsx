"use client";

import { useEffect } from "react";
import { isDbConnectionError, OFFLINE_MESSAGE } from "@/lib/db-errors";

export default function ConfirmationError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const offline = isDbConnectionError(error) || /offline|internet|database/i.test(error.message || "");

  useEffect(() => {
    console.error("[order confirmation]", error);
  }, [error]);

  return (
    <div className="min-h-[70vh] bg-[#F5F0EB]">
      <div className="mx-auto flex max-w-[560px] flex-col items-center justify-center px-6 py-24 text-center">
        <p className="font-[family-name:var(--font-gallery-sans),Arial,sans-serif] text-[12px] font-medium uppercase tracking-[0.26em] text-[#103F38]">
          Order confirmation
        </p>
        <h1 className="mt-4 font-[family-name:var(--font-gallery-serif),Georgia,serif] text-3xl font-normal text-[#171917] sm:text-4xl">
          Unable to load your order details.
        </h1>
        <p className="mt-3 font-[family-name:var(--font-gallery-sans),Arial,sans-serif] text-[14px] leading-[1.65] text-[#62645F]">
          {offline ? OFFLINE_MESSAGE : "Please try again to view your acquisition request."}
        </p>
        <button
          type="button"
          onClick={() => reset()}
          className="mt-8 inline-flex h-12 items-center justify-center rounded-[10px] bg-[#103F38] px-6 font-[family-name:var(--font-gallery-sans),Arial,sans-serif] text-[14px] font-semibold text-white transition-colors duration-180 hover:bg-[#185349] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#103F38]"
        >
          Try Again
        </button>
      </div>
    </div>
  );
}
