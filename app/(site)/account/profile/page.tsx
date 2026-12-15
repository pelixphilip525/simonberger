import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { AccountProfileForms } from "@/components/account-profile-forms";

export const dynamic = "force-dynamic";
export const metadata = { title: "Profile" };

export default async function ProfilePage() {
  const session = await requireUser();
  const user = await prisma.user.findUnique({
    where: { id: session.id },
    select: { birthMonth: true, birthDay: true },
  });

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

      <AccountProfileForms
        initialName={session.name}
        email={session.email}
        initialPhone={session.phone || ""}
        initialAvatarUrl={session.avatarUrl}
        initialBirthMonth={user?.birthMonth ?? null}
        initialBirthDay={user?.birthDay ?? null}
      />
    </div>
  );
}
