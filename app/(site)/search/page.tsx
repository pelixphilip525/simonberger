import Link from "next/link";
import { searchProducts } from "@/lib/catalog";
import { withCataloguePricing } from "@/lib/catalog-pricing";
import { getSession } from "@/lib/auth";
import { getArchive } from "@/lib/archive";
import { ProductGrid } from "@/components/product-card";
import { PageHero } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Search" };

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  const session = await getSession();
  const found = q.trim().length >= 2 ? await searchProducts(q, 24) : [];
  const products = await withCataloguePricing(found, session?.id ?? null);
  const archive = q.trim().length < 2 ? [] : getArchive().filter((entry) => `${entry.title} ${entry.credit || ""}`.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <div className="mx-auto max-w-page px-page-x py-12">
      <PageHero title="Search" text={q ? `Results for “${q}”.` : "Use the search icon, or add a query to this page."} />
      <ProductGrid products={products} />
      {archive.length > 0 && (
        <ul className="mt-10 space-y-2 text-sm">
          {archive.map((entry) => (
            <li key={entry.slug}>
              <Link className="hover:text-teal" href={entry.kind === "exhibition" ? `/exhibitions/${entry.slug}` : `/projects/${entry.slug}`}>{entry.title}</Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
