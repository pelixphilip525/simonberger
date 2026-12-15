import { PageTransitionSkeleton } from "@/components/page-transition-skeleton";

export default function ProcessLoading() {
  return (
    <PageTransitionSkeleton
      kicker="Process"
      title="From Impact to Image"
      lede="The image is not painted onto the glass. It is drawn into it through controlled strikes."
      variant="gallery"
    />
  );
}
