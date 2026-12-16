import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { AccountShell } from "@/components/account-shell";

export const dynamic = "force-dynamic";

async function AccountAccess() {
  const session = await getSession();
  if (!session) redirect("/login?next=/account");
  return null;
}

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Suspense fallback={null}>
        <AccountAccess />
      </Suspense>
      <AccountShell logoutAction={logout}>{children}</AccountShell>
    </>
  );
}

async function logout() {
  "use server";
  const { clearSession } = await import("@/lib/auth");
  const { redirect: go } = await import("next/navigation");
  await clearSession();
  go("/");
}
