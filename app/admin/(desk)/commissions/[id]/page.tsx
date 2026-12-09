import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { updateCommission } from "@/app/admin/actions";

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
    <div className="max-w-3xl">
      <h1 className="font-serif text-5xl">{row.reference}</h1>
      <p className="mt-4 text-sm leading-relaxed">{row.description}</p>
      {row.instructions && <p className="mt-2 text-sm text-stone">{row.instructions}</p>}
      <ul className="mt-4 text-sm">{Object.entries(config).map(([key, value]) => <li key={key}>{options.find((item) => item.id === value)?.label || value}</li>)}</ul>
      <p className="mt-4 text-sm">{contact.name} · {contact.email}<br />{contact.line1}, {contact.city}, {contact.country}</p>
      <ul className="mt-4 space-y-2 text-sm">
        {row.uploads.map((file) => (
          <li key={file.id}><a className="text-teal" href={`/api/commissions/${row.id}/files/${file.id}`}>{file.originalName}</a></li>
        ))}
      </ul>
      <form action={updateCommission} className="mt-6 grid gap-3 border border-line bg-white p-5">
        <input type="hidden" name="id" value={row.id} />
        <label><span className="label">Status</span><select className="field" name="status" defaultValue={row.status}>{statuses.map((status) => <option key={status}>{status}</option>)}</select></label>
        <label><span className="label">Amount due USD</span><input className="field" name="payable" defaultValue={row.payableCents == null ? "" : (row.payableCents / 100).toString()} /></label>
        <label><span className="label">Timeline</span><input className="field" name="timeline" defaultValue={row.timelineNote || ""} /></label>
        <label><span className="label">Internal notes</span><textarea className="field min-h-24" name="internalNotes" defaultValue={row.internalNotes} /></label>
        <label><span className="label">Message to the customer</span><textarea className="field min-h-24" name="reply" /></label>
        <button className="bg-teal px-4 py-3 text-sm text-white">Save</button>
      </form>
    </div>
  );
}
