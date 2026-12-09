import { prisma } from "@/lib/db";
import { saveOption } from "@/app/admin/actions";
import { formatUsd } from "@/lib/utils";
import { EmptyState, PageHeader, Panel, Pill, btnPrimary } from "@/components/admin/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Commission options" };

export default async function OptionsPage() {
  const options = await prisma.commissionOption.findMany({ orderBy: { sortOrder: "asc" } });
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Catalog"
        title="Commission options"
        description="The choices clients see in the commission wizard, grouped by category. Hidden options stay saved but are not shown."
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <Panel title="Options" padded={false}>
          {options.length === 0 ? (
            <EmptyState title="No options yet" text="Add options to build the commission wizard." />
          ) : (
            <ul className="divide-y divide-line">
              {options.map((option) => (
                <li key={option.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-sm">
                  <div className="min-w-0">
                    <p className="font-medium">{option.label}</p>
                    <p className="text-xs text-stone">{option.groupLabel}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="tabular-nums text-stone">
                      {option.priceCents == null ? "No price" : formatUsd(option.priceCents)}
                    </span>
                    <Pill tone={option.active ? "success" : "muted"}>{option.active ? "Shown" : "Hidden"}</Pill>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Add an option">
          <form action={saveOption} className="grid gap-3">
            <input className="field" name="groupKey" placeholder="Group key, e.g. glass" required />
            <input className="field" name="groupLabel" placeholder="Group label" required />
            <input className="field" name="label" placeholder="Option label" required />
            <input className="field" name="price" placeholder="USD price, optional" />
            <input className="field" name="sortOrder" placeholder="Sort" defaultValue="0" />
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="active" defaultChecked /> Active
            </label>
            <button type="submit" className={`${btnPrimary} justify-self-start`}>
              Add option
            </button>
          </form>
        </Panel>
      </div>
    </div>
  );
}
