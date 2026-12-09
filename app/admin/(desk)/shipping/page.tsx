import { prisma } from "@/lib/db";
import { saveShipping } from "@/app/admin/actions";
import { formatUsd } from "@/lib/utils";
import { EmptyState, PageHeader, Panel, Pill, btnPrimary } from "@/components/admin/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Shipping" };

export default async function ShippingAdmin() {
  const methods = await prisma.shippingMethod.findMany({ orderBy: { sortOrder: "asc" } });
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Catalog"
        title="Shipping"
        description="Delivery methods offered to clients. Methods without a price are shown as quoted."
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Panel title="Methods" padded={false}>
          {methods.length === 0 ? (
            <EmptyState title="No shipping methods" text="Add a method so clients can choose delivery." />
          ) : (
            <ul className="divide-y divide-line">
              {methods.map((method) => (
                <li key={method.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 text-sm">
                  <div className="min-w-0">
                    <p className="font-medium">{method.name}</p>
                    {method.countries && <p className="text-xs text-stone">{method.countries}</p>}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="tabular-nums">{method.priceCents == null ? "Quoted" : formatUsd(method.priceCents)}</span>
                    <Pill tone={method.active ? "success" : "muted"}>{method.active ? "Active" : "Hidden"}</Pill>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Add a method">
          <form action={saveShipping} className="grid gap-3">
            <input className="field" name="name" placeholder="Name" required />
            <textarea className="field" name="description" placeholder="Description" />
            <input className="field" name="price" placeholder="USD, blank if quoted" />
            <input
              className="field"
              name="countries"
              placeholder="Country codes, comma separated, blank for all"
            />
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="active" defaultChecked /> Active
            </label>
            <button type="submit" className={`${btnPrimary} justify-self-start`}>
              Add method
            </button>
          </form>
        </Panel>
      </div>
    </div>
  );
}
