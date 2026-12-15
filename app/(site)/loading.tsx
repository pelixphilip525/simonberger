import { PageTransitionSkeleton } from "@/components/page-transition-skeleton";

/** Default fallback for routes without their own loading.tsx — text layout only. */
export default function SiteLoading() {
  return <PageTransitionSkeleton variant="editorial" />;
}
