import { requireUser } from "@/lib/auth";
import { AccountProfileForms } from "@/components/account-profile-forms";
import { EmailVerificationNotice } from "@/components/email-verification-notice";

export const dynamic = "force-dynamic";
export const metadata = { title: "Profile" };

export default async function ProfilePage() {
  const session = await requireUser();

  return (
    <div className="account-overview">
      <header className="account-header">
        <p className="account-header__kicker">
          <span>Account</span>
          <span className="account-header__rule" aria-hidden />
        </p>
        <h1 className="account-header__title">Profile</h1>
        <p className="account-header__lede">Keep your personal information up to date.</p>
      </header>

      {!session.emailVerified && <EmailVerificationNotice />}

      <AccountProfileForms
        initialName={session.name}
        email={session.email}
        initialPhone={session.phone || ""}
        initialAvatarUrl={session.avatarUrl}
      />
    </div>
  );
}
