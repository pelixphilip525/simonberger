import { PageTransitionSkeleton } from "@/components/page-transition-skeleton";

export default function AcquisitionBenefitsLoading() {
  return (
    <div aria-busy="true" aria-live="polite">
      <PageTransitionSkeleton
        kicker="Acquisition Benefits"
        title="Privileges Designed for Collectors"
        lede="Thoughtfully considered opportunities to begin, deepen, and personalize your collection — without a complicated membership."
        variant="editorial"
      />
      <div className="page-shell acq-page__grid pb-16" aria-hidden>
        {Array.from({ length: 6 }, (_, index) => (
          <article key={index} className="acq-page__card">
            <span className="account-page-skeleton__block account-page-skeleton__status" />
            <span className="account-page-skeleton__block account-page-skeleton__card-title" />
            <span className="account-page-skeleton__block account-page-skeleton__line" />
            <span className="account-page-skeleton__block account-page-skeleton__line account-page-skeleton__line--short" />
          </article>
        ))}
      </div>
      <span className="sr-only">Loading acquisition benefits</span>
    </div>
  );
}
