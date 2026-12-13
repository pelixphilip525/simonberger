import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { updateCommission } from "@/app/admin/actions";
import { statusLabel } from "@/lib/utils";
import { AdminField, PageHeader, Panel, btnPrimary } from "@/components/admin/ui";
import { CommissionBriefCard } from "@/components/admin/commission-brief";

export const dynamic = "force-dynamic";

const statuses = ["SUBMITTED", "IN_REVIEW", "QUOTED", "PAYMENT_CONFIRMED", "DESIGN_PREPARATION", "PRODUCTION", "INSPECTION", "DISPATCHED", "DELIVERED", "CANCELLED"];

const SPEC_LABELS: Record<string, string> = {
  type: "Artwork Type",
  artworkType: "Artwork Type",
  scale: "Scale",
  size: "Scale",
  orientation: "Orientation",
  glass: "Glass",
  glassColor: "Glass",
  framing: "Framing",
  frame: "Framing",
  presentation: "Presentation",
};

const SPEC_ORDER = ["type", "artworkType", "scale", "size", "orientation", "glass", "glassColor", "framing", "frame", "presentation"];

const META_KEYS = new Set([
  "requestType",
  "sourceProductId",
  "sourceProductSlug",
  "sourceProductTitle",
]);

function buildSpecs(config: Record<string, string>, options: { id: string; label: string }[]) {
  const entries = Object.entries(config).filter(([key, v]) => Boolean(v) && !META_KEYS.has(key));
  entries.sort(([a], [b]) => {
    const ia = SPEC_ORDER.indexOf(a);
    const ib = SPEC_ORDER.indexOf(b);
    if (ia === -1 && ib === -1) return a.localeCompare(b);
    if (ia === -1) return 1;
    if (ib === -1) return -1;
    return ia - ib;
  });
  return entries.map(([key, value]) => ({
    key,
    label: SPEC_LABELS[key] || key.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase()),
    value: options.find((item) => item.id === value)?.label || value,
  }));
}

export default async function CommissionAdmin({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const row = await prisma.commission.findUnique({ where: { id }, include: { uploads: true, messages: true } });
  if (!row) notFound();
  const contact = (row.contact || {}) as Record<string, string>;
  const config = (row.configuration || {}) as Record<string, string>;
  const options = await prisma.commissionOption.findMany();
  const specs = buildSpecs(config, options);
  const isCustomization = config.requestType === "CUSTOMIZATION";
  const sourceTitle = config.sourceProductTitle;
  const sourceSlug = config.sourceProductSlug;

  return (
    <div className="max-w-4xl space-y-6">
      <PageHeader
        eyebrow={isCustomization ? "Customization" : "Commissions"}
        title={row.reference}
        description={
          isCustomization && sourceTitle
            ? `${statusLabel(row.status)} · Tailoring “${sourceTitle}”`
            : statusLabel(row.status)
        }
        actions={
          <Link href="/admin/commissions" className="text-sm text-stone transition hover:text-ink">
            All commissions
          </Link>
        }
      />

      {isCustomization && sourceTitle && (
        <Panel>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-teal">Existing catalogue work</p>
          <p className="mt-2 font-serif text-2xl tracking-tight text-ink">{sourceTitle}</p>
          <p className="mt-2 text-sm text-stone">
            This brief customizes an existing piece — it is not a blank-slate commission.
            {sourceSlug ? (
              <>
                {" "}
                <Link href={`/works/${sourceSlug}`} className="font-medium text-teal underline-offset-2 hover:underline">
                  View work →
                </Link>
              </>
            ) : null}
          </p>
        </Panel>
      )}

      <CommissionBriefCard
        commissionId={row.id}
        description={row.description}
        instructions={row.instructions}
        specs={specs}
        contact={contact}
        uploads={row.uploads.map((f) => ({
          id: f.id,
          originalName: f.originalName,
          mimeType: f.mime,
          size: f.size,
        }))}
      />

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
