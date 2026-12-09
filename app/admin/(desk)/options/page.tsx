import { prisma } from "@/lib/db";
import { saveOption } from "@/app/admin/actions";
import { formatUsd } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function OptionsPage() {
  const options = await prisma.commissionOption.findMany({ orderBy: { sortOrder: "asc" } });
  return (
    <div className="max-w-3xl">
      <h1 className="font-serif text-5xl">Commission options</h1>
      <ul className="mt-6 space-y-2 text-sm">
        {options.map((option) => (
          <li key={option.id} className="border border-line bg-white px-4 py-3">{option.groupLabel}: {option.label} · {option.priceCents == null ? "No price" : formatUsd(option.priceCents)} · {option.active ? "Shown" : "Hidden"}</li>
        ))}
      </ul>
      <form action={saveOption} className="mt-8 grid gap-3 border border-line bg-white p-5">
        <input className="field" name="groupKey" placeholder="Group key, e.g. glass" required />
        <input className="field" name="groupLabel" placeholder="Group label" required />
        <input className="field" name="label" placeholder="Option label" required />
        <input className="field" name="price" placeholder="USD price, optional" />
        <input className="field" name="sortOrder" placeholder="Sort" defaultValue="0" />
        <label className="text-sm"><input type="checkbox" name="active" defaultChecked /> Active</label>
        <button className="bg-teal px-4 py-3 text-sm text-white">Add option</button>
      </form>
    </div>
  );
}
