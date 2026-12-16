import { PageTransitionSkeleton } from "@/components/page-transition-skeleton";

export default function ExhibitionDetailLoading() {
  return <PageTransitionSkeleton kicker="Archive" title="Exhibition" variant="gallery" />;
}
