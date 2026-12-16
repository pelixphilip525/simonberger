export default function WorkDetailLoading() {
  return (
    <div className="work-detail page-shell" aria-busy="true" aria-live="polite">
      <div className="route-page-skeleton__work">
        <span className="account-page-skeleton__block route-page-skeleton__media" aria-hidden />
        <div>
          <span className="account-page-skeleton__block account-page-skeleton__status" aria-hidden />
          <span className="account-page-skeleton__block account-page-skeleton__title" aria-hidden />
          <span className="account-page-skeleton__block account-page-skeleton__line account-page-skeleton__line--short" aria-hidden />
          <span className="account-page-skeleton__block account-page-skeleton__amount" aria-hidden />
          <span className="account-page-skeleton__block account-page-skeleton__line" aria-hidden />
          <span className="account-page-skeleton__block account-page-skeleton__line" aria-hidden />
          <span className="account-page-skeleton__block account-page-skeleton__button" aria-hidden />
        </div>
      </div>
      <span className="sr-only">Loading artwork</span>
    </div>
  );
}
