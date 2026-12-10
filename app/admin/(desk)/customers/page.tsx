import Link from "next/link";
import { prisma } from "@/lib/db";
import { formatWhen } from "@/lib/utils";
import { EmptyState, PageHeader, Panel, Pill, btnPrimary, btnRow, btnSecondary, humanize } from "@/components/admin/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Customers" };

export default async function CustomersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q: rawQuery = "" } = await searchParams;
  const q = rawQuery.trim().slice(0, 120);

  const where = q
    ? {
        OR: [
          { name: { contains: q, mode: "insensitive" as const } },
          { email: { contains: q, mode: "insensitive" as const } },
        ],
      }
    : {};

  const [users, suspended, total] = await Promise.all([
    prisma.user.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: { _count: { select: { orders: true, commissions: true } } },
    }),
    prisma.$queryRaw<{ id: string }[]>`SELECT "id" FROM "User" WHERE "suspendedAt" IS NOT NULL`,
    prisma.user.count(),
  ]);
  const suspendedIds = new Set(suspended.map((row) => row.id));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Clients"
        title="Customers"
        description={`${total} ${total === 1 ? "account" : "accounts"} registered. Open a customer to edit details, reset a password, or manage access.`}
      />

      <Panel
        title="Directory"
        description={q ? `Showing matches for “${q}”.` : "Search by name or email."}
        action={
          <form action="/admin/customers" className="flex flex-wrap items-center gap-2">
            <input
              className="field w-56 max-w-full"
              type="search"
              name="q"
              defaultValue={q}
              placeholder="Name or email"
              aria-label="Search customers"
            />
            <button type="submit" className={`${btnPrimary} px-3 py-2`}>
              Search
            </button>
            {q && (
              <Link href="/admin/customers" className={`${btnSecondary} px-3 py-2`}>
                Clear
              </Link>
            )}
          </form>
        }
        padded={false}
      >
        {users.length === 0 ? (
          <EmptyState
            title={q ? "No matching customers" : "No customers yet"}
            text={q ? "Try a different name or email." : "Collectors who create an account will appear here."}
          />
        ) : (
          <ul className="divide-y divide-line">
            {users.map((user) => {
              const isSuspended = suspendedIds.has(user.id);
              const activity = [
                `${user._count.orders} ${user._count.orders === 1 ? "order" : "orders"}`,
                `${user._count.commissions} ${user._count.commissions === 1 ? "commission" : "commissions"}`,
              ].join(" · ");
              return (
                <li
                  key={user.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 transition hover:bg-ivory/70"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link href={`/admin/customers/${user.id}`} prefetch={false} className="font-medium text-ink hover:text-teal">
                        {user.name}
                      </Link>
                      {user.role === "ADMIN" && <Pill tone="teal">{humanize(user.role)}</Pill>}
                      {isSuspended && <Pill tone="danger">Suspended</Pill>}
                    </div>
                    <p className="mt-0.5 truncate text-sm text-stone">{user.email}</p>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right text-xs text-stone">
                      <p>{activity}</p>
                      <p className="mt-0.5">Joined {formatWhen(user.createdAt)}</p>
                    </div>
                    <Link href={`/admin/customers/${user.id}`} prefetch={false} className={btnRow}>
                      Manage →
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
    </div>
  );
}
