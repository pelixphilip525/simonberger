import { PageTransitionSkeleton } from "@/components/page-transition-skeleton";

export default function CommissionsLoading() {
  return (
    <PageTransitionSkeleton
      kicker="Custom Commissions"
      title="Your Portrait in Glass"
      lede="A personal story, transformed into a singular work of art."
      variant="journey"
    />
  );
}
