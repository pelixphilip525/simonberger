import Link from "next/link";
import { prisma } from "@/lib/db";
import { formatWhen } from "@/lib/utils";
import { EmptyState, PageHeader, Panel, Pill, btnPrimary, humanize, tableClass } from "@/components/admin/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Customers" };

export default async function CustomersPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q: rawQuery = "" } = await searchParams;
  const q = rawQuery.trim().slice(0, 120);

  const where = q
    ? { OR: [{ name: { contains: q, mode: "insensitive" as const } }, { email: { contains: q, mode: "insensitive" as const } }] }
    : {};

  const [users, suspended] = await Promise.all([
    prisma.user.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: { _count: { select: { orders: true, commissions: true } } },
    }),
    prisma.$queryRaw<{ id: string }[]>`SELECT "id" FROM "User" WHERE "suspendedAt" IS NOT NULL`,
  ]);
  const suspendedIds = new Set(suspended.map((row) => row.id));
  const total = await prisma.user.count();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Clients"
        title="Customers"
        description={`${total} ${total === 1 ? "account" : "accounts"} registered. Open a customer to edit details, reset a password, or manage access.`}
      />

      <form action="/admin/customers" className="flex flex-wrap gap-2">
        <input
          className="field max-w-md flex-1"
          type="search"
          name="q"
          defaultValue={q}
          placeholder="Search by name or email"
          aria-label="Search customers"
        />
        <button type="submit" className={btnPrimary}>
          Search
        </button>
        {q && (
          <Link href="/admin/customers" className="inline-flex items-center px-3 text-sm text-stone hover:text-ink">
            Clear
          </Link>
        )}
      </form>

      <Panel padded={false}>
        {users.length === 0 ? (
          <EmptyState title={q ? "No matching customers" : "No customers yet"} text={q ? "Try a different name or email." : "Collectors who create an account will appear here."} />
        ) : (
          <div className={tableClass.wrap}>
            <table className={tableClass.table}>
              <thead className={tableClass.head}>
                <tr>
                  <th className={tableClass.th}>Name</th>
                  <th className={tableClass.th}>Email</th>
                  <th className={tableClass.th}>Role</th>
                  <th className={tableClass.th}>Status</th>
                  <th className={`${tableClass.th} text-right`}>Orders</th>
                  <th className={`${tableClass.th} text-right`}>Commissions</th>
                  <th className={tableClass.th}>Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {users.map((user) => {
                  const isSuspended = suspendedIds.has(user.id);
                  return (
                    <tr key={user.id} className={tableClass.row}>
                      <td className={tableClass.td}>
                        <Link href={`/admin/customers/${user.id}`} className="font-medium underline decoration-line underline-offset-4 hover:text-teal">
                          {user.name}
                        </Link>
                      </td>
                      <td className={`${tableClass.td} break-all text-stone`}>{user.email}</td>
                      <td className={tableClass.td}>
                        <Pill tone={user.role === "ADMIN" ? "teal" : "neutral"}>{humanize(user.role)}</Pill>
                      </td>
                      <td className={tableClass.td}>
                        {isSuspended ? <Pill tone="danger">Suspended</Pill> : <Pill tone="success">Active</Pill>}
                      </td>
                      <td className={`${tableClass.td} text-right tabular-nums`}>{user._count.orders}</td>
                      <td className={`${tableClass.td} text-right tabular-nums`}>{user._count.commissions}</td>
                      <td className={`${tableClass.td} whitespace-nowrap text-stone`}>{formatWhen(user.createdAt)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}
