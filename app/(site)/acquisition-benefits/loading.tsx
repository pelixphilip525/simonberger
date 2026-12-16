export default function AcquisitionBenefitsLoading() {
  return (
    <div className="acq-benefit-page" aria-busy="true" aria-live="polite">
      <section className="acq-hero">
        <img src="/acquisition-benefits/00-hero.webp" alt="" />
        <div className="acq-hero__veil" aria-hidden />
        <div className="acq-benefit-shell acq-hero__inner">
          <div className="acq-hero__copy">
            <p className="acq-hero__eyebrow">
              <span>Exceptional acquisition opportunities</span>
            </p>
            <h1>More Reasons to Make It Yours.</h1>
            <p className="acq-hero__lede">
              Discover thoughtfully considered privileges designed to bring extraordinary art closer to you.
            </p>
          </div>
        </div>
      </section>
      <div className="acq-benefit-shell">
        <div className="acq-personal acq-personal--loading" aria-hidden>
          <span className="account-page-skeleton__block acq-personal__icon" />
          <span className="account-page-skeleton__block account-page-skeleton__line" />
        </div>
        <div className="acq-feature-grid" aria-hidden>
          {Array.from({ length: 6 }, (_, index) => (
            <article key={index} className="acq-feature acq-feature--loading">
              <span className="account-page-skeleton__block account-page-skeleton__status" />
              <span className="account-page-skeleton__block account-page-skeleton__card-title" />
              <span className="account-page-skeleton__block account-page-skeleton__line" />
            </article>
          ))}
        </div>
      </div>
      <span className="sr-only">Loading acquisition benefits</span>
    </div>
  );
}
