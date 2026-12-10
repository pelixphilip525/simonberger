import { prisma } from "@/lib/db";
import { ProductForm } from "@/components/admin/product-form";
import { PageHeader, Panel } from "@/components/admin/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "New work" };

export default async function NewProductPage() {
  const categories = await prisma.category.findMany({ orderBy: { sortOrder: "asc" } });
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Catalogue"
        title="New work"
        description="Add a piece to the studio catalogue. Pricing can stay open until you are ready to quote."
      />
      <Panel className="max-w-3xl">
        <ProductForm categories={categories} />
      </Panel>
    </div>
  );
}
