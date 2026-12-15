import { PageTransitionSkeleton } from "@/components/page-transition-skeleton";

export default function CollectionsLoading() {
  return (
    <PageTransitionSkeleton
      kicker="Collections"
      title="Curated Collections"
      lede="Portraits, sculptures, installations, and editioned works when the studio publishes them."
      variant="covers"
    />
  );
}
