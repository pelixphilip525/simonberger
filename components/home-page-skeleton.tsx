/**
 * Homepage route fallback — mirrors hero → trust → featured → process layout
 * with shimmer only (no visible “Loading” label).
 */
export function HomePageSkeleton() {
  return (
    <div className="home-page-skeleton" aria-busy="true" aria-live="polite">
      <section className="home-page-skeleton__hero" aria-hidden>
        <div className="home-page-skeleton__hero-copy">
          <span className="home-page-skeleton__line home-page-skeleton__line--hero-title" />
          <span className="home-page-skeleton__line home-page-skeleton__line--hero-title-sm" />
          <span className="home-page-skeleton__line home-page-skeleton__line--hero-lede" />
          <span className="home-page-skeleton__line home-page-skeleton__line--hero-lede-sm" />
          <div className="home-page-skeleton__hero-ctas">
            <span className="home-page-skeleton__cta" />
            <span className="home-page-skeleton__cta home-page-skeleton__cta--ghost" />
          </div>
        </div>
      </section>

      <section className="trust-bar" aria-hidden>
        <div className="trust-bar__inner page-shell home-page-skeleton__trust">
          {Array.from({ length: 4 }, (_, index) => (
            <div key={index} className="trust-bar__item">
              <span className="home-page-skeleton__icon" />
              <div className="trust-bar__copy home-page-skeleton__trust-copy">
                <span className="home-page-skeleton__line home-page-skeleton__line--md" />
                <span className="home-page-skeleton__line home-page-skeleton__line--sm" />
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="page-shell home-page-skeleton__section" aria-hidden>
        <div className="home-page-skeleton__section-head">
          <span className="home-page-skeleton__line home-page-skeleton__line--kicker" />
          <span className="home-page-skeleton__line home-page-skeleton__line--section-title" />
        </div>
        <div className="home-page-skeleton__grid">
          {Array.from({ length: 8 }, (_, index) => (
            <div key={index} className="home-page-skeleton__card">
              <div className="home-page-skeleton__media" />
              <span className="home-page-skeleton__line home-page-skeleton__line--md" />
              <span className="home-page-skeleton__line home-page-skeleton__line--sm" />
            </div>
          ))}
        </div>
      </section>

      <section className="feature-split home-page-skeleton__split" aria-hidden>
        <div className="feature-split__inner">
          <div className="feature-split__media home-page-skeleton__split-media" />
          <div className="feature-split__copy home-page-skeleton__split-copy">
            <span className="home-page-skeleton__line home-page-skeleton__line--kicker" />
            <span className="home-page-skeleton__line home-page-skeleton__line--section-title" />
            <span className="home-page-skeleton__line home-page-skeleton__line--lede" />
            <span className="home-page-skeleton__line" />
            <span className="home-page-skeleton__line" />
            <span className="home-page-skeleton__line home-page-skeleton__line--sm" />
            <span className="home-page-skeleton__line home-page-skeleton__line--link" />
          </div>
        </div>
      </section>

      <span className="sr-only">Loading studio homepage</span>
    </div>
  );
}
