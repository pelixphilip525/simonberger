export default function LoginLoading() {
  return (
    <div className="auth-standalone-page page-shell" aria-busy="true" aria-live="polite">
      <div className="auth-modal-panel auth-modal-panel--standalone route-page-skeleton__auth">
        <span className="account-page-skeleton__block account-page-skeleton__amount" aria-hidden />
        <span className="account-page-skeleton__block account-page-skeleton__line" aria-hidden />
        <span className="account-page-skeleton__block account-page-skeleton__input" aria-hidden />
        <span className="account-page-skeleton__block account-page-skeleton__input" aria-hidden />
        <span className="account-page-skeleton__block account-page-skeleton__button" aria-hidden />
      </div>
      <span className="sr-only">Loading sign in</span>
    </div>
  );
}
