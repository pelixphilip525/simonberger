/**
 * Instant route fallback while the server finishes the page payload.
 * Mirrors a typical studio page: title block first, then media slots —
 * never a blank screen with only a spinner.
 */
export function PageTransitionSkeleton({
  title = "Loading",
  kicker = "Studio",
}: {
  title?: string;
  kicker?: string;
}) {
  return (
    <div className="page-shell page-transition-skeleton" aria-busy="true" aria-live="polite">
      <header className="page-hero">
        <p className="page-hero__kicker">
          <span>{kicker}</span>
          <span className="page-hero__rule" aria-hidden />
        </p>
        <h1 className="page-hero__title">{title}</h1>
        <div className="page-transition-skeleton__lines" aria-hidden>
          <span className="page-transition-skeleton__line page-transition-skeleton__line--lg" />
          <span className="page-transition-skeleton__line" />
        </div>
      </header>

      <div className="page-transition-skeleton__grid" aria-hidden>
        {Array.from({ length: 6 }, (_, index) => (
          <div key={index} className="page-transition-skeleton__card">
            <div className="page-transition-skeleton__media" />
            <span className="page-transition-skeleton__line page-transition-skeleton__line--title" />
            <span className="page-transition-skeleton__line page-transition-skeleton__line--sm" />
          </div>
        ))}
      </div>
      <span className="sr-only">Loading page content</span>
    </div>
  );
}
