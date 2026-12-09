import { prisma } from "@/lib/db";
import { formatWhen } from "@/lib/utils";
import { EmptyState, PageHeader, Panel, Pill, tableClass } from "@/components/admin/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Newsletter" };

export default async function NewsletterAdmin() {
  const rows = await prisma.newsletterSubscriber.findMany({ orderBy: { createdAt: "desc" } });
  const active = rows.filter((row) => row.active).length;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Clients"
        title="Newsletter"
        description={`${active} active ${active === 1 ? "subscriber" : "subscribers"} of ${rows.length} total.`}
      />

      <Panel padded={false}>
        {rows.length === 0 ? (
          <EmptyState title="No subscribers yet" text="Email sign-ups from the website will appear here." />
        ) : (
          <div className={tableClass.wrap}>
            <table className={tableClass.table}>
              <thead className={tableClass.head}>
                <tr>
                  <th className={tableClass.th}>Email</th>
                  <th className={tableClass.th}>Status</th>
                  <th className={tableClass.th}>Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((row) => (
                  <tr key={row.id} className={tableClass.row}>
                    <td className={tableClass.td}>{row.email}</td>
                    <td className={tableClass.td}>
                      <Pill tone={row.active ? "success" : "muted"}>{row.active ? "Active" : "Unsubscribed"}</Pill>
                    </td>
                    <td className={`${tableClass.td} text-stone`}>{formatWhen(row.createdAt)}</td>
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
