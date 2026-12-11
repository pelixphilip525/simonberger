"use client";

import type { CommissionEstimateResult } from "@/lib/commission-pricing";
import { formatMoneyRange } from "@/lib/commission-pricing";

function CalculatorIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect width="16" height="20" x="4" y="2" rx="2" />
      <line x1="8" x2="16" y1="6" y2="6" />
      <line x1="16" x2="16" y1="14" y2="18" />
      <path d="M16 10h.01" />
      <path d="M12 10h.01" />
      <path d="M8 10h.01" />
      <path d="M12 14h.01" />
      <path d="M8 14h.01" />
      <path d="M12 18h.01" />
      <path d="M8 18h.01" />
    </svg>
  );
}

function AlertIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
      <path d="M12 9v4" />
      <path d="M12 17h.01" />
    </svg>
  );
}

export function CommissionEstimatePanel({
  estimate,
  loading = false,
  compact = false,
}: {
  estimate: CommissionEstimateResult;
  loading?: boolean;
  compact?: boolean;
}) {
  const rows = [
    estimate.breakdown.base,
    estimate.breakdown.orientation,
    estimate.breakdown.glass,
    estimate.breakdown.framing,
    estimate.breakdown.presentation,
  ];

  const hasRange = estimate.estimatedMinCents !== null && estimate.estimatedMaxCents !== null;

  return (
    <aside
      aria-label="Commission price estimate"
      aria-live="polite"
      className={`rounded-[16px] border border-[#DEDAD4] bg-[#FAF7F3] ${compact ? "p-5" : "p-6"} space-y-4`}
    >
      <div className="flex items-center gap-2.5 text-[#103F38]">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[#E9EDE6]">
          <CalculatorIcon />
        </span>
        <div className="min-w-0">
          <h3 className="font-serif text-[20px] font-medium leading-tight text-[#171917]">
            Your Commission Estimate
          </h3>
          {loading && <p className="text-[11px] text-[#62645F]">Updating estimate…</p>}
        </div>
      </div>

      <dl className="space-y-2.5 border-t border-[#DEDAD4] pt-4 text-[13.5px]">
        {rows.map((row) => (
          <div key={row.label} className="flex items-baseline justify-between gap-3">
            <dt className="text-[#62645F]">{row.label}</dt>
            <dd className={`text-right font-medium ${row.customQuote ? "text-[#806331]" : "text-[#171917]"}`}>
              {row.display}
            </dd>
          </div>
        ))}
      </dl>

      <div className="border-t border-[#DEDAD4] pt-4">
        <p className="text-[11px] font-semibold uppercase tracking-[1.2px] text-[#62645F]">
          Estimated Artwork Price
        </p>

        {estimate.status === "CUSTOM_QUOTATION_REQUIRED" ? (
          <div className="mt-2 space-y-1.5">
            <p className="font-serif text-[26px] font-medium leading-tight text-[#103F38]">
              Custom quotation required
            </p>
            <p className="text-[13px] leading-relaxed text-[#62645F]">
              Your selected requirements need an individual assessment by the studio. A personalized quotation will be
              prepared after reviewing your commission brief.
            </p>
          </div>
        ) : estimate.status === "INCOMPLETE" || !hasRange ? (
          <p className="mt-2 text-[14px] leading-relaxed text-[#62645F]">
            Configure your artwork to receive an estimate.
          </p>
        ) : (
          <p className="mt-1.5 font-serif text-[30px] font-medium leading-[1.2] text-[#103F38] sm:text-[32px]">
            {formatMoneyRange(estimate.estimatedMinCents!, estimate.estimatedMaxCents!)}{" "}
            <span className="text-[16px] font-sans font-medium text-[#62645F]">{estimate.currency}</span>
          </p>
        )}

        <ul className="mt-3 space-y-1 text-[12px] leading-relaxed text-[#62645F]">
          <li>Shipping and applicable taxes are not included.</li>
          <li>Final pricing is subject to studio approval.</li>
          <li className="font-medium text-[#171917]">Payment due today: $0.</li>
        </ul>
      </div>

      {estimate.reviewNotices.length > 0 && (
        <div
          role="note"
          className="flex items-start gap-2.5 rounded-[10px] border border-[#DCCBA7] bg-[#F6EFE1] p-3.5 text-[#695025]"
        >
          <span className="mt-0.5 shrink-0 text-[#806331]">
            <AlertIcon />
          </span>
          <div className="space-y-1 text-[12.5px] leading-relaxed">
            <p className="font-semibold">Configuration requires review</p>
            {estimate.reviewNotices.map((notice) => (
              <p key={notice}>{notice}</p>
            ))}
          </div>
        </div>
      )}
    </aside>
  );
}
