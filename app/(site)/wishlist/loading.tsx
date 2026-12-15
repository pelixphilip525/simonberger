import { PageTransitionSkeleton } from "@/components/page-transition-skeleton";

export default function WishlistLoading() {
  return (
    <PageTransitionSkeleton
      kicker="Collection"
      title="Wishlist"
      variant="catalog"
    />
  );
}
