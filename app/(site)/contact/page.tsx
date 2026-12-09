import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { ContactForm } from "@/components/contact-form";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Contact",
  description: "Connect with Simon Berger Studio for artwork acquisitions, bespoke commissions, exhibitions, or general inquiries.",
};

export default async function ContactPage({ searchParams }: { searchParams: Promise<{ work?: string }> }) {
  const { work } = await searchParams;
  const settings = await getSettings();
  const product = work ? await prisma.product.findUnique({ where: { slug: work } }) : null;

  return (
    <ContactForm
      productId={product?.id}
      productTitle={product?.title}
      initialTopic={product ? "Artwork acquisition" : ""}
      contact={settings.contact}
    />
  );
}
