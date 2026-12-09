import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { AccountShell } from "@/components/account-shell";

export const dynamic = "force-dynamic";

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/login?next=/account");

  return (
    <AccountShell name={session.name} email={session.email} avatarUrl={session.avatarUrl} logoutAction={logout}>
      {children}
    </AccountShell>
  );
}

async function logout() {
  "use server";
  const { clearSession } = await import("@/lib/auth");
  const { redirect: go } = await import("next/navigation");
  await clearSession();
  go("/");
}
