import { PageHero } from "@/components/ui";
import { ProductGridSkeleton } from "@/components/product-grid-skeleton";

const intro =
  "Original glass portraits, sculptures, and panels from the studio archive. Listed works can be purchased directly; use Customize to tailor an existing piece.";

export default function WorksLoading() {
  return (
    <div className="works-page mx-auto max-w-page px-page-x" aria-busy="true">
      <PageHero kicker="Collection" title="Works" text={intro} />
      <div className="works-filter works-filter--loading" aria-hidden />
      <ProductGridSkeleton count={8} />
      <span className="sr-only">Loading works</span>
    </div>
  );
}
