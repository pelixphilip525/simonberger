import Link from "next/link";
import { prisma } from "@/lib/db";
import { formatUsd } from "@/lib/utils";
import { Icon } from "@/components/icons";
import { EmptyState, PageHeader, Panel, Pill, btnPrimary, btnSecondary, humanize, tableClass, type Tone } from "@/components/admin/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Works" };

function availabilityTone(availability: string): Tone {
  if (availability === "AVAILABLE") return "success";
  if (availability === "SOLD") return "danger";
  if (availability === "RESERVED") return "attention";
  return "neutral";
}

export default async function ProductsAdmin() {
  const products = await prisma.product.findMany({ orderBy: { sortOrder: "asc" }, include: { category: true } });
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Catalog"
        title="Works"
        description="Every artwork in the catalogue. Unpublished works are hidden from the website."
        actions={
          <Link href="/admin/products/new" className={btnPrimary}>
            <Icon name="plus" className="h-4 w-4" />
            New work
          </Link>
        }
      />

      <Panel padded={false}>
        {products.length === 0 ? (
          <EmptyState title="No works yet" text="Add your first work to start building the catalogue." />
        ) : (
          <div className={tableClass.wrap}>
            <table className={tableClass.table}>
              <thead className={tableClass.head}>
                <tr>
                  <th className={tableClass.th}>Title</th>
                  <th className={tableClass.th}>Category</th>
                  <th className={tableClass.th}>Availability</th>
                  <th className={tableClass.th}>Price</th>
                  <th className={tableClass.th}>Website</th>
                  <th className={`${tableClass.th} text-right`}>
                    <span className="sr-only">Edit</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {products.map((product) => (
                  <tr key={product.id} className={tableClass.row}>
                    <td className={tableClass.td}>
                      <Link
                        href={`/admin/products/${product.id}`}
                        className="font-medium text-ink underline decoration-line underline-offset-4 transition hover:text-teal hover:decoration-teal"
                      >
                        {product.title}
                      </Link>
                    </td>
                    <td className={`${tableClass.td} text-stone`}>{product.category.name}</td>
                    <td className={tableClass.td}>
                      <Pill tone={availabilityTone(product.availability)}>{humanize(product.availability)}</Pill>
                    </td>
                    <td className={`${tableClass.td} tabular-nums`}>{formatUsd(product.priceCents)}</td>
                    <td className={tableClass.td}>
                      <Pill tone={product.published ? "teal" : "muted"}>{product.published ? "Published" : "Hidden"}</Pill>
                    </td>
                    <td className={`${tableClass.td} text-right`}>
                      <Link href={`/admin/products/${product.id}`} className={`${btnSecondary} px-3 py-1.5`}>
                        <Icon name="filePen" className="h-3.5 w-3.5" />
                        Edit
                      </Link>
                    </td>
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
