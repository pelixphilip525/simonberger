import { PageTransitionSkeleton } from "@/components/page-transition-skeleton";

export default function NewCommissionLoading() {
  return (
    <PageTransitionSkeleton
      kicker="Bespoke Commissions"
      title="Your Portrait in Glass"
      lede="A personal vision, transformed into a singular work of art."
      variant="form"
    />
  );
}
