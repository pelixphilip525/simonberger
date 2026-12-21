import { AuthForms } from "@/components/auth-forms";
import { mediaSizes, mediaSrcSet, mediaUrl } from "@/lib/media-url";

export const metadata = { title: "Sign in" };

const OAUTH_ERRORS: Record<string, string> = {
  google_not_configured: "Google sign-in is not configured yet. Please add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to .env.",
  google_cancelled: "Google sign-in was cancelled. You can try again or sign in with email.",
  google_failed: "Could not complete Google sign-in. Please try again.",
  suspended: "This account has been suspended. Contact the studio if you think this is a mistake.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const { next = "/", error } = await searchParams;
  const oauthError = error ? OAUTH_ERRORS[error] : null;

  return (
    <div className="auth-standalone-page page-shell">
      <div className="auth-modal-panel auth-modal-panel--standalone">
        <div className="auth-modal-brand">
          <img
            src={mediaUrl("archive/logo/logo.png")}
            srcSet={mediaSrcSet(mediaUrl("archive/logo/logo.png"))}
            sizes={mediaSizes("logo")}
            alt="Simon Berger Glass Art"
            className="auth-modal-logo"
            width={240}
            height={120}
            decoding="async"
          />
        </div>
        {oauthError && (
          <div className="auth-alert auth-alert--error mb-5" role="alert">
            <span>{oauthError}</span>
          </div>
        )}
        <AuthForms mode="login" next={next} />
      </div>
    </div>
  );
}
