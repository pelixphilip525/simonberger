import { PageTransitionSkeleton } from "@/components/page-transition-skeleton";

export default function WorksLoading() {
  return (
    <PageTransitionSkeleton
      kicker="Collection"
      title="Works"
      lede="Original glass portraits, sculptures, and panels from the studio archive."
      variant="catalog"
    />
  );
}