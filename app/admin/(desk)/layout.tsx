import Link from "next/link";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { getDeskCounts } from "@/lib/admin-counts";
import { AdminNav, type AdminNavGroup } from "@/components/admin/admin-nav";
import { AdminAlertBar, AdminToast } from "@/components/admin/admin-alerts";

export const dynamic = "force-dynamic";

export const metadata = { title: "Studio desk" };

export default async function DeskLayout({ children }: { children: React.ReactNode }) {
  const [admin, counts] = await Promise.all([requireAdmin(), getDeskCounts()]);

  const groups: AdminNavGroup[] = [
    {
      label: "Overview",
      items: [{ href: "/admin", label: "Dashboard", icon: "dashboard" }],
    },
    {
      label: "Sales",
      items: [
        { href: "/admin/orders", label: "Orders", icon: "bag", badge: counts.ordersAwaitingPayment },
        { href: "/admin/commissions", label: "Commissions", icon: "filePen", badge: counts.newCommissions },
        { href: "/admin/payments", label: "Payments", icon: "shieldCheck", badge: counts.latePayments },
        { href: "/admin/wallets", label: "Wallets", icon: "wallet" },
      ],
    },
    {
      label: "Clients",
      items: [
        { href: "/admin/messages", label: "Messages", icon: "chat", badge: counts.unreadMessages },
        { href: "/admin/calls", label: "Call schedules", icon: "phone", badge: counts.callRequests },
        { href: "/admin/customers", label: "Customers", icon: "user" },
        { href: "/admin/newsletter", label: "Newsletter", icon: "mail" },
      ],
    },
    {
      label: "Catalog",
      items: [
        { href: "/admin/products", label: "Works", icon: "frame" },
        { href: "/admin/options", label: "Commission options", icon: "sliders" },
        { href: "/admin/shipping", label: "Shipping", icon: "truck" },
      ],
    },
    {
      label: "Site",
      items: [{ href: "/admin/content", label: "Content", icon: "globe" }],
    },
  ];

  return (
    <div className="min-h-screen bg-ivory text-ink lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
      <aside className="flex flex-col gap-6 bg-teal px-4 py-5 text-ivory lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto lg:px-5 lg:py-7 [scrollbar-color:rgba(255,255,255,0.28)_transparent] [scrollbar-width:thin]">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <Link href="/admin" className="font-serif text-2xl text-white">
              Studio desk
            </Link>
            <p className="mt-1 truncate text-xs text-mist">{admin.email}</p>
          </div>
        </div>

        <AdminNav groups={groups} />

        <div className="mt-auto hidden border-t border-white/10 pt-4 text-sm lg:block">
          <Link href="/" className="text-mist transition hover:text-white">
            ← Back to website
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
      </Suspense>
    </div>
  );
}
