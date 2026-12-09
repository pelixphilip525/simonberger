import Link from "next/link";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export const metadata = { title: "Studio desk" };

const links = [
  ["/admin", "Overview"],
  ["/admin/products", "Works"],
  ["/admin/orders", "Orders"],
  ["/admin/commissions", "Commissions"],
  ["/admin/payments", "Payments"],
  ["/admin/wallets", "Wallets"],
  ["/admin/customers", "Customers"],
  ["/admin/messages", "Messages"],
  ["/admin/calls", "Call schedules"],
  ["/admin/options", "Commission options"],
  ["/admin/shipping", "Shipping"],
  ["/admin/content", "Content"],
  ["/admin/newsletter", "Newsletter"],
];

export default async function DeskLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  return (
    <div className="min-h-screen bg-ivory text-ink">
      <div className="grid min-h-screen lg:grid-cols-[220px_1fr]">
        <aside className="border-b border-line bg-sand px-5 py-6 lg:border-b-0 lg:border-r">
          <Link href="/" className="font-serif text-2xl">Studio desk</Link>
          <p className="mt-1 text-xs text-stone">{admin.email}</p>
          <nav className="mt-6 flex flex-col gap-2 text-sm">
            {links.map(([href, label]) => (
              <Link key={href} href={href} className="hover:text-teal">{label}</Link>
            ))}
          </nav>
        </aside>
        <div className="px-5 py-8 md:px-10">{children}</div>
      </div>
    </div>
  );
}
