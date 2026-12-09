import { AuthForms } from "@/components/auth-forms";

export const metadata = { title: "Sign in" };

const OAUTH_ERRORS: Record<string, string> = {
  google_not_configured: "Google sign-in is not configured yet. Please add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to .env.",
  google_cancelled: "Google sign-in was cancelled. You can try again or sign in with email.",
  google_failed: "Could not complete Google sign-in. Please try again.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const { next = "/account", error } = await searchParams;
  const oauthError = error ? OAUTH_ERRORS[error] : null;

  return (
    <div className="mx-auto max-w-md px-5 py-16">
      <h1 className="mb-6 font-serif text-5xl">Sign in</h1>
      {oauthError && (
        <p className="mb-5 rounded-lg border border-[#A33D36]/30 bg-[#FDF4F3] px-4 py-3 text-sm text-[#A33D36]" role="alert">
          {oauthError}
        </p>
      )}
      <AuthForms mode="login" next={next} />
    </div>
  );
}
