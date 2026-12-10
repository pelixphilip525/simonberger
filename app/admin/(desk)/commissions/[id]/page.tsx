import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { updateCommission } from "@/app/admin/actions";
import { statusLabel } from "@/lib/utils";
import { AdminField, PageHeader, Panel, btnPrimary } from "@/components/admin/ui";

export const dynamic = "force-dynamic";

const statuses = ["SUBMITTED", "IN_REVIEW", "QUOTED", "PAYMENT_CONFIRMED", "DESIGN_PREPARATION", "PRODUCTION", "INSPECTION", "DISPATCHED", "DELIVERED", "CANCELLED"];

export default async function CommissionAdmin({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const row = await prisma.commission.findUnique({ where: { id }, include: { uploads: true, messages: true } });
  if (!row) notFound();
  const contact = (row.contact || {}) as Record<string, string>;
  const config = (row.configuration || {}) as Record<string, string>;
  const options = await prisma.commissionOption.findMany();
  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader
        eyebrow="Commissions"
        title={row.reference}
        description={row.description}
        actions={
          <Link href="/admin/commissions" className="text-sm text-stone transition hover:text-ink">
            All commissions
          </Link>
        }
      />

      {(row.instructions || Object.keys(config).length > 0 || contact.name || row.uploads.length > 0) && (
        <Panel>
          <h2 className="font-serif text-2xl tracking-tight">Brief</h2>
          {row.instructions && <p className="mt-3 text-sm leading-relaxed text-stone">{row.instructions}</p>}
          {Object.keys(config).length > 0 && (
            <ul className="mt-4 space-y-1.5 text-sm">
              {Object.entries(config).map(([key, value]) => (
                <li key={key} className="text-stone">
                  <span className="text-ink">{options.find((item) => item.id === value)?.label || value}</span>
                </li>
              ))}
            </ul>
          )}
          {(contact.name || contact.email) && (
            <p className="mt-4 border-t border-line pt-4 text-sm leading-relaxed">
              {contact.name}
              {contact.email ? ` · ${contact.email}` : ""}
              {(contact.line1 || contact.city || contact.country) && (
                <>
                  <br />
                  {[contact.line1, contact.city, contact.country].filter(Boolean).join(", ")}
                </>
              )}
            </p>
          )}
          {row.uploads.length > 0 && (
            <ul className="mt-4 space-y-2 border-t border-line pt-4 text-sm">
              {row.uploads.map((file) => (
                <li key={file.id}>
                  <a className="text-teal transition hover:underline" href={`/api/commissions/${row.id}/files/${file.id}`}>
                    {file.originalName}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      )}

      <Panel>
        <h2 className="font-serif text-2xl tracking-tight">Studio reply</h2>
        <form action={updateCommission} className="mt-5 grid gap-4">
          <input type="hidden" name="id" value={row.id} />
          <AdminField label="Status">
            <select className="field" name="status" defaultValue={row.status}>
              {statuses.map((status) => (
                <option key={status} value={status}>
                  {statusLabel(status)}
                </option>
              ))}
            </select>
          </AdminField>
          <AdminField label="Amount due USD">
            <input className="field" name="payable" defaultValue={row.payableCents == null ? "" : (row.payableCents / 100).toString()} />
          </AdminField>
          <AdminField label="Timeline">
            <input className="field" name="timeline" defaultValue={row.timelineNote || ""} />
          </AdminField>
          <AdminField label="Internal notes">
            <textarea className="field min-h-24" name="internalNotes" defaultValue={row.internalNotes} />
          </AdminField>
          <AdminField label="Message to the customer">
            <textarea className="field min-h-24" name="reply" />
          </AdminField>
          <div>
            <button className={btnPrimary}>Save</button>
          </div>
        </form>
      </Panel>
    </div>
  );
}
