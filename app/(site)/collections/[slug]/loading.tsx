import { PageTransitionSkeleton } from "@/components/page-transition-skeleton";

export default function CollectionLoading() {
  return (
    <PageTransitionSkeleton
      kicker="Collection"
      title="Collection"
      variant="catalog"
    />
  );
}
