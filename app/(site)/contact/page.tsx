import { Suspense } from "react";
import { getSettings } from "@/lib/settings";
import { ContactForm } from "@/components/contact-form";
import { PageTransitionSkeleton } from "@/components/page-transition-skeleton";

export const revalidate = 60;
export const preferredRegion = "sin1";
export const metadata = {
  title: "Contact",
  description: "Connect with Simon Berger Studio for artwork acquisitions, bespoke commissions, exhibitions, or general inquiries.",
};

export default async function ContactPage() {
  const settings = await getSettings();
  return (
    <Suspense
      fallback={
        <PageTransitionSkeleton
          kicker="Contact"
          title="Get in Touch"
          lede="Connect with the studio for acquisitions, commissions, or general inquiries."
          variant="form"
        />
      }
    >
      <ContactForm contact={settings.contact} />
    </Suspense>
  );
}
