import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { mediaUrl } from "@/lib/files";
import { ProductForm } from "@/components/admin/product-form";
import { PageHeader, Panel, Pill, btnSecondary } from "@/components/admin/ui";
import { archiveProduct, removeProductImage, setMainProductImage } from "@/app/admin/actions";

export const dynamic = "force-dynamic";

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [product, categories] = await Promise.all([
    prisma.product.findUnique({ where: { id }, include: { images: { orderBy: { sortOrder: "asc" } } } }),
    prisma.category.findMany({ orderBy: { sortOrder: "asc" } }),
  ]);
  if (!product) notFound();
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Edit work"
        title={product.title}
        description={product.published ? "Published. Visitors can see this work on the website." : "Hidden. Visitors cannot see this work until it is published."}
        actions={
          <Link href="/admin/products" className={btnSecondary}>
            Back to works
          </Link>
        }
      />

      <Panel
        title="Photographs"
        description="The first photograph is the main image. The others appear beside it on the website, in this order."
      >
        {product.images.length === 0 ? (
          <p className="text-sm text-stone">No photographs yet. Add one in the details form below.</p>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {product.images.map((image, index) => (
              <li key={image.id} className="overflow-hidden border border-line bg-ivory">
                <div className="relative flex aspect-[4/3] items-center justify-center bg-sand">
                  <img src={mediaUrl(image.storageKey)} alt={image.alt || product.title} loading="lazy" className="h-full w-full object-contain" />
                  {index === 0 && (
                    <span className="absolute left-2 top-2">
                      <Pill tone="teal">Main</Pill>
                    </span>
                  )}
                </div>
                <div className="flex items-center justify-between gap-3 px-3 py-2.5">
                  {index === 0 ? (
                    <span className="text-xs text-stone">Shown first</span>
                  ) : (
                    <form action={setMainProductImage}>
                      <input type="hidden" name="imageId" value={image.id} />
                      <button type="submit" className={`${btnSecondary} px-3 py-1.5 text-xs`}>
                        Make main
                      </button>
                    </form>
                  )}
                  <form action={removeProductImage}>
                    <input type="hidden" name="imageId" value={image.id} />
                    <button type="submit" className="text-xs font-medium text-red-900 hover:underline">
                      Remove from work
                    </button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <ProductForm categories={categories} product={product} />

      <Panel title="Hide this work" description="Archiving hides the work from the website and marks it as archived.">
        <form action={archiveProduct}>
          <input type="hidden" name="id" value={product.id} />
          <button type="submit" className="text-sm font-medium text-red-900 hover:underline">
            Archive this work
          </button>
        </form>
      </Panel>
    </div>
  );
}
