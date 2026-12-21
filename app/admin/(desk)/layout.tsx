import Link from "next/link";
import { Suspense } from "react";
import { requireAdmin, type SessionUser } from "@/lib/auth";
import { getDeskCounts, type DeskCounts } from "@/lib/admin-counts";
import { AdminNav, type AdminNavGroup } from "@/components/admin/admin-nav";
import { AdminAlertBar, AdminLiveSync, AdminToast } from "@/components/admin/admin-alerts";
import { AdminThemeToggle } from "@/components/admin/admin-theme";
import { OfflineError, isDbConnectionError, toOfflineError } from "@/lib/db-errors";

export const dynamic = "force-dynamic";

export const metadata = { title: "Studio desk" };

export default async function DeskLayout({ children }: { children: React.ReactNode }) {
  let admin: SessionUser;
  let counts: DeskCounts;
  try {
    [admin, counts] = await Promise.all([requireAdmin(), getDeskCounts()]);
  } catch (error) {
    if (isDbConnectionError(error)) {
      throw toOfflineError(error) ?? new OfflineError();
    }
    throw error;
  }

  const groups: AdminNavGroup[] = [
    {
      label: "Overview",
      items: [{ href: "/admin", label: "Dashboard", icon: "dashboard" }],
    },
    {
      label: "Sales",
      items: [
        { href: "/admin/commissions", label: "Commissions", icon: "filePen", badge: counts.newCommissions },
        { href: "/admin/pricing", label: "Commission pricing", icon: "sliders" },
        { href: "/admin/promotions", label: "Promotions & Benefits", icon: "gift" },
        { href: "/admin/payments", label: "Payments", icon: "shieldCheck", badge: counts.pendingDeposits + counts.latePayments },
        { href: "/admin/wallets", label: "Wallets", icon: "wallet" },
      ],
    },
    {
      label: "Clients",
      items: [
        { href: "/admin/messages", label: "Messages", icon: "chat", badge: counts.unreadMessages },
        { href: "/admin/calls", label: "Call schedules", icon: "phone", badge: counts.callRequests },
        { href: "/admin/customers", label: "Customers", icon: "user" },
        { href: "/admin/visitors", label: "Locations", icon: "globe" },
        { href: "/admin/newsletter", label: "Newsletter", icon: "mail" },
      ],
    },
    {
      label: "Catalog",
      items: [
        { href: "/admin/products", label: "Works", icon: "frame" },
        { href: "/admin/shipping", label: "Shipping", icon: "truck" },
      ],
    },
    {
      label: "Site",
      items: [{ href: "/admin/content", label: "Content", icon: "globe" }],
    },
  ];

  return (
    <div className="admin-desk min-h-screen overflow-x-clip bg-ivory text-ink lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
      <aside className="admin-desk__aside flex min-w-0 flex-col gap-7 bg-teal px-4 py-5 text-ivory lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto lg:px-5 lg:py-7 [scrollbar-color:rgba(255,255,255,0.22)_transparent] [scrollbar-width:thin]">
        <div className="min-w-0 border-b border-white/10 pb-5">
          <Link href="/admin" className="font-serif text-[1.65rem] leading-none tracking-[-0.02em] text-white">
            Studio desk
          </Link>
          <p className="mt-2 truncate text-xs text-mist/80">{admin.email}</p>
          <div className="mt-4">
            <AdminThemeToggle />
          </div>
        </div>

        <AdminNav groups={groups} />

        <div className="mt-auto hidden border-t border-white/10 pt-5 text-sm lg:block">
          <Link href="/" className="inline-flex items-center gap-2 text-mist/80 transition hover:text-white">
            <span aria-hidden>←</span>
            <span>Back to website</span>
          </Link>
        </div>
      </aside>

      <main className="min-w-0 px-5 py-8 md:px-10 md:py-10">
        <div className="mx-auto max-w-6xl space-y-8">
          <AdminAlertBar counts={counts} />
          {children}
        </div>
      </main>

      <Suspense fallback={null}>
        <AdminToast />
        <AdminLiveSync />
      </Suspense>
    </div>
  );
}
