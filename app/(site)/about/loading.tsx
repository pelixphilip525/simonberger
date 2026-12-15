import { PageTransitionSkeleton } from "@/components/page-transition-skeleton";

export default function AboutLoading() {
  return (
    <PageTransitionSkeleton
      kicker="Studio · About the Artist"
      title="About the Artist"
      variant="split"
    />
  );
}
