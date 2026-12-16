import { PageTransitionSkeleton } from "@/components/page-transition-skeleton";

export default function CheckoutLoading() {
  return <PageTransitionSkeleton kicker="Basket" title="Your Basket" variant="editorial" />;
}
