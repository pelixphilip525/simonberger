import { PageTransitionSkeleton } from "@/components/page-transition-skeleton";

export default function ContactLoading() {
  return (
    <PageTransitionSkeleton
      kicker="Contact"
      title="Get in Touch"
      lede="Connect with the studio for acquisitions, commissions, or general inquiries."
      variant="form"
    />
  );
}
