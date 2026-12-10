"use client";

import { Icon } from "@/components/icons";

const SERIF = "font-[family-name:var(--font-gallery-serif),Georgia,serif]";
const SANS = "font-[family-name:var(--font-gallery-sans),Arial,sans-serif]";

export default function ProductsError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto w-full max-w-[1440px] box-border">
      <section
        role="alert"
        className="flex min-h-[320px] flex-col items-center justify-center rounded-[16px] border border-[#DEDAD4] bg-[#FAF7F3] px-6 py-12 text-center shadow-[0_4px_20px_rgba(36,30,23,0.035)]"
      >
        <div className="flex h-[64px] w-[64px] items-center justify-center rounded-full bg-[#F1E5E1] text-[#A33D36]">
          <Icon name="alertCircle" className="h-7 w-7" />
        </div>
        <h1 className={`mt-5 ${SERIF} text-[28px] font-medium leading-[1.2] text-[#171917]`}>
          Unable to load the catalogue
        </h1>
        <p className={`mt-2 max-w-[400px] ${SANS} text-[14px] leading-[1.6] text-[#62645F]`}>
          Please try again to view your artwork records.
        </p>
        <button
          type="button"
          onClick={() => reset()}
          className={`mt-6 inline-flex h-[48px] min-w-[140px] items-center justify-center rounded-[10px] bg-[#103F38] px-5 ${SANS} text-[14px] font-semibold text-white transition-colors duration-180 hover:bg-[#185349] active:bg-[#0B302A]`}
        >
          Try again
        </button>
      </section>
    </div>
  );
}
