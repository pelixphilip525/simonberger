import Link from "next/link";
import { prisma } from "@/lib/db";
import { formatWhen, statusLabel } from "@/lib/utils";
import { EmptyState, PageHeader, Panel, Pill, btnRow, humanize, paymentTone, tableClass } from "@/components/admin/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Commissions" };

export default async function CommissionsAdmin() {
  const rows = await prisma.commission.findMany({
    where: { status: { not: "DRAFT" } },
    orderBy: { createdAt: "desc" },
  });
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Sales"
        title="Commissions"
        description="Bespoke commission requests submitted by clients. Submitted requests are highlighted in the sidebar until reviewed."
      />

      <Panel padded={false}>
        {rows.length === 0 ? (
          <EmptyState title="No commissions yet" text="Submitted commission requests will appear here." />
        ) : (
          <div className={tableClass.wrap}>
            <table className={tableClass.table}>
              <thead className={tableClass.head}>
                <tr>
                  <th className={tableClass.th}>Reference</th>
                  <th className={tableClass.th}>Status</th>
                  <th className={tableClass.th}>Payment</th>
                  <th className={tableClass.th}>Submitted</th>
                  <th className={`${tableClass.th} text-right`}>Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((row) => (
                  <tr key={row.id} className={tableClass.row}>
                    <td className={tableClass.td}>
                      <Link href={`/admin/commissions/${row.id}`} className="font-serif text-lg hover:text-teal">
                        {row.reference}
                      </Link>
                    </td>
                    <td className={tableClass.td}>
                      <Pill tone={row.status === "SUBMITTED" ? "attention" : "teal"}>{statusLabel(row.status)}</Pill>
                    </td>
                    <td className={tableClass.td}>
                      <Pill tone={paymentTone(row.paymentStatus)}>{humanize(row.paymentStatus)}</Pill>
                    </td>
                    <td className={`${tableClass.td} text-stone`}>{formatWhen(row.createdAt)}</td>
                    <td className={`${tableClass.td} text-right`}>
                      <Link href={`/admin/commissions/${row.id}`} className={btnRow}>
                        View →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}
