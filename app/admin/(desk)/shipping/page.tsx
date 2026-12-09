import { prisma } from "@/lib/db";
import { saveShipping } from "@/app/admin/actions";
import { formatUsd } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function ShippingAdmin() {
  const methods = await prisma.shippingMethod.findMany({ orderBy: { sortOrder: "asc" } });
  return (
    <div className="max-w-3xl">
      <h1 className="font-serif text-5xl">Shipping</h1>
      <ul className="mt-6 space-y-2 text-sm">
        {methods.map((method) => (
          <li key={method.id} className="border border-line bg-white px-4 py-3">{method.name} · {method.priceCents == null ? "Quoted" : formatUsd(method.priceCents)}</li>
        ))}
      </ul>
      <form action={saveShipping} className="mt-8 grid gap-3 border border-line bg-white p-5">
        <input className="field" name="name" placeholder="Name" required />
        <textarea className="field" name="description" placeholder="Description" />
        <input className="field" name="price" placeholder="USD, blank if quoted" />
        <input className="field" name="countries" placeholder="Country codes, comma separated, blank for all" />
        <label className="text-sm"><input type="checkbox" name="active" defaultChecked /> Active</label>
        <button className="bg-teal px-4 py-3 text-sm text-white">Add method</button>
      </form>
    </div>
  );
}
