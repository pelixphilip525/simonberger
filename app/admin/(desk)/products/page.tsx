import Link from "next/link";
import { prisma } from "@/lib/db";
import { formatUsd } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function ProductsAdmin() {
  const products = await prisma.product.findMany({ orderBy: { sortOrder: "asc" }, include: { category: true } });
  return (
    <div>
      <div className="flex items-end justify-between">
        <h1 className="font-serif text-5xl">Works</h1>
        <Link href="/admin/products/new" className="bg-teal px-4 py-2 text-sm text-white">New work</Link>
      </div>
      <table className="mt-6 w-full text-left text-sm">
        <thead className="text-xs uppercase tracking-[0.14em] text-stone"><tr><th className="py-2">Title</th><th>Category</th><th>Status</th><th>Price</th></tr></thead>
        <tbody>
          {products.map((product) => (
            <tr key={product.id} className="border-t border-line">
              <td className="py-3"><Link href={`/admin/products/${product.id}`} className="hover:text-teal">{product.title}</Link></td>
              <td>{product.category.name}</td>
              <td>{product.availability}</td>
              <td>{formatUsd(product.priceCents)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
