export default function ResetPasswordLoading() {
  return (
    <div className="mx-auto max-w-md px-5 py-16" aria-busy="true" aria-live="polite">
      <h1 className="mb-6 font-serif text-5xl">New password</h1>
      <span className="account-page-skeleton__block account-page-skeleton__input" aria-hidden />
      <span className="account-page-skeleton__block account-page-skeleton__input mt-4" aria-hidden />
      <span className="account-page-skeleton__block account-page-skeleton__button" aria-hidden />
      <span className="sr-only">Loading password reset</span>
    </div>
  );
}
