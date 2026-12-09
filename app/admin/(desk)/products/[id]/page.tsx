import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { ProductForm } from "@/components/admin/product-form";
import { archiveProduct } from "@/app/admin/actions";

export const dynamic = "force-dynamic";

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [product, categories] = await Promise.all([
    prisma.product.findUnique({ where: { id }, include: { images: true } }),
    prisma.category.findMany({ orderBy: { sortOrder: "asc" } }),
  ]);
  if (!product) notFound();
  return (
    <div>
      <h1 className="mb-6 font-serif text-5xl">{product.title}</h1>
      <ProductForm categories={categories} product={product} />
      <form action={archiveProduct} className="mt-6">
        <input type="hidden" name="id" value={product.id} />
        <button className="text-sm text-red-900">Archive this work</button>
      </form>
    </div>
  );
}
