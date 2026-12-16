import { PageTransitionSkeleton } from "@/components/page-transition-skeleton";

export default function CustomizeWorkLoading() {
  return (
    <PageTransitionSkeleton
      kicker="Works"
      title="Customize this work"
      lede="Adjust the artwork details before you continue."
      variant="form"
    />
  );
}
