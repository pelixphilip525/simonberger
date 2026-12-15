import { PageTransitionSkeleton } from "@/components/page-transition-skeleton";

export default function ExhibitionsLoading() {
  return (
    <PageTransitionSkeleton
      kicker="Archive"
      title="Exhibitions"
      variant="gallery"
    />
  );
}
