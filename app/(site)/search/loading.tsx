import { PageTransitionSkeleton } from "@/components/page-transition-skeleton";

export default function SearchLoading() {
  return (
    <PageTransitionSkeleton
      kicker="Search"
      title="Search"
      lede="Use the search icon, or add a query to this page."
      variant="catalog"
    />
  );
}
