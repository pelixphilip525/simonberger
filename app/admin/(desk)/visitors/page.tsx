import { listVisitorLocationHistory } from "@/lib/user-locations";
import { PageHeader } from "@/components/admin/ui";
import { VisitorsTable, type VisitorRowItem } from "@/components/admin/visitors-table";

export const dynamic = "force-dynamic";
export const metadata = { title: "Locations History" };

export default async function VisitorsAdmin() {
  const raw = await listVisitorLocationHistory(500);
  const rows: VisitorRowItem[] = raw.map((row) => ({
    id: row.id,
    userId: row.userId,
    name: row.name,
    email: row.email,
    ip: row.ip,
    country: row.country,
    area: row.area,
    path: row.path,
    createdAt: row.createdAt.toISOString(),
  }));

  const registered = rows.filter((r) => r.userId).length;
  const guests = rows.length - registered;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Clients"
        title="Locations History"
        description={`Latest ${rows.length} visits (${registered} registered, ${guests} ${guests === 1 ? "guest" : "guests"}).`}
      />

      <VisitorsTable rows={rows} />
    </div>
  );
}
