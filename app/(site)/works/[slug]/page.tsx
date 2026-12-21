import { cache } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { cardInclude, cardListInclude, catalogJoin, toCard } from "@/lib/catalog";
import { withCataloguePricing } from "@/lib/catalog-pricing";
import { mediaUrl } from "@/lib/files";
import { formatDimensions, formatUsd, hasListedPrice, isPurchasable } from "@/lib/utils";
import { Gallery } from "@/components/gallery";
import { Icon } from "@/components/icons";
import { ProductGrid } from "@/components/product-card";
import { PurchaseActions } from "@/components/purchase-actions";
import { WorkPrice } from "@/components/work-price";
import { ArtworkConsultation } from "@/components/artwork-consultation";
import { buyerFeedbackFor } from "@/lib/buyer-feedback";
import type { Metadata } from "next";

export const revalidate = 30;
export const preferredRegion = "sin1";

const getPublishedWork = cache(async (slug: string) =>
  prisma.product.findFirst({
    where: { slug, published: true },
    include: { ...cardInclude, category: true },
    ...catalogJoin,
  }),
);

export async function generateStaticParams() {
  try {
    const rows = await prisma.product.findMany({
      where: { published: true },
      select: { slug: true },
    });
    return rows.map((row) => ({ slug: row.slug }));
  } catch {
    // Pooler drops should not fail the production build; pages still render on demand.
    return [];
  }
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const product = await getPublishedWork(slug);
  if (!product) return { title: "Work" };
  const image = product.images[0];
  return {
    title: product.title,
    description: product.description.slice(0, 160),
    openGraph: {
      images: image ? [{ url: mediaUrl(image.storageKey), alt: image.alt || product.title }] : [],
    },
  };
}

function splitMaterial(material: string | null) {
  if (!material) return { medium: null as string | null, frame: null as string | null };
  const parts = material
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1));
  if (parts.length >= 2) return { medium: parts[0], frame: parts.slice(1).join(", ") };
  if (material.toLowerCase().includes("frame")) return { medium: "Glass", frame: parts[0] || material };
  return { medium: parts[0] || material, frame: null };
}

function formatAvailability(availability: string) {
  if (availability === "ON_REQUEST") return "On request";
  if (availability === "AVAILABLE") return "Available";
  if (availability === "SOLD") return "Sold";
  return availability;
}

export default async function WorkPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await getPublishedWork(slug);
  if (!product) notFound();

  const related = await prisma.product.findMany({
    where: { published: true, categoryId: product.categoryId, NOT: { id: product.id } },
    include: cardListInclude,
    take: 4,
    ...catalogJoin,
  });

  const priced = await withCataloguePricing([toCard(product), ...related.map(toCard)], null);
  const card = priced[0];
  if (!card) notFound();
  const relatedCards = priced.slice(1);
  const purchasable = isPurchasable(product);
  const listed = hasListedPrice(product);
  const { medium, frame } = splitMaterial(product.material);
  const displayPriceCents =
    card.discountedPriceCents != null &&
    card.priceCents != null &&
    card.discountedPriceCents > 0 &&
    card.discountedPriceCents < card.priceCents
      ? card.discountedPriceCents
      : product.priceCents;
  const priceText =
    displayPriceCents != null && displayPriceCents > 0
      ? formatUsd(displayPriceCents)
      : product.availability === "SOLD"
        ? "Sold"
        : "Price on request";
  const shippingText =
    product.shippingNotes?.trim() || "Shipping is calculated at checkout for your destination. Collection by appointment can be arranged.";
  const sold = product.availability === "SOLD";
  const feedback = sold ? buyerFeedbackFor(product.slug, product.title) : null;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "VisualArtwork",
    name: product.title,
    description: product.description,
    artMedium: product.material || "Glass",
    image: product.images.map((image) => mediaUrl(image.storageKey)),
    ...(product.widthCm ? { width: `${product.widthCm} cm` } : {}),
    ...(product.heightCm ? { height: `${product.heightCm} cm` } : {}),
    ...(listed && displayPriceCents != null
      ? {
          offers: {
            "@type": "Offer",
            priceCurrency: "USD",
            price: displayPriceCents / 100,
            availability: purchasable ? "https://schema.org/InStock" : "https://schema.org/LimitedAvailability",
          },
        }
      : {}),
  };

  return (
    <article className="work-detail page-shell">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <nav className="work-breadcrumb" aria-label="Breadcrumb">
        <ol className="work-breadcrumb__list">
          <li>
            <Link href="/works" className="work-breadcrumb__link">
              Works
            </Link>
          </li>
          <li className="work-breadcrumb__sep" aria-hidden>
            <Icon name="chevronRight" />
          </li>
          <li>
            <Link href={`/works?category=${product.category.slug}`} className="work-breadcrumb__link">
              {product.category.name}
            </Link>
          </li>
          <li className="work-breadcrumb__sep" aria-hidden>
            <Icon name="chevronRight" />
          </li>
          <li>
            <span className="work-breadcrumb__current" aria-current="page">
              {product.title}
            </span>
          </li>
        </ol>
      </nav>

      <div className="work-detail__grid">
        <div className="work-detail__media">
          <Gallery
            title={product.title}
            category={product.category.name}
            material={product.material}
            priceCents={displayPriceCents}
            purchasable={purchasable}
            availability={product.availability}
            images={product.images.map((image) => ({
              src: mediaUrl(image.storageKey),
              alt: image.alt || product.title,
              credit: image.credit,
            }))}
          />
        </div>

        <div className="work-detail__info">
          <p className="work-detail__kicker">{product.category.name}</p>
          <h1 className="work-detail__title">{product.title}</h1>
          <p className="work-detail__artist">
            <Link href="/about" className="work-detail__artist-link">
              Simon Berger
            </Link>
            {" · Glass art"}
          </p>

          <hr className="work-detail__divider" />

          <WorkPrice slug={product.slug} initialText={priceText} sold={sold} />
          <p className="work-detail__desc">{product.description}</p>

          {feedback ? (
            <aside className="work-feedback" aria-labelledby="work-feedback-heading">
              <p className="work-feedback__kicker" id="work-feedback-heading">
                Feedback
              </p>
              <blockquote className="work-feedback__quote">
                {feedback.sentences.map((sentence) => (
                  <p key={sentence}>{sentence}</p>
                ))}
              </blockquote>
              <p className="work-feedback__by">
                {feedback.collector}
                <span aria-hidden> · </span>
                {feedback.place}
              </p>
            </aside>
          ) : null}

          <hr className="work-detail__divider" />

          <section className="work-specs" aria-labelledby="work-specs-heading">
            <h2 id="work-specs-heading" className="work-specs__heading">
              Artwork Details
            </h2>
            <dl className="work-specs__list">
              <SpecRow icon="layers" label="Material" value={medium || product.material} />
              <SpecRow icon="frame" label="Frame" value={frame} />
              <SpecRow
                icon="expand"
                label="Dimensions"
                value={formatDimensions(product) || "Not recorded in the archive"}
              />
              <SpecRow icon="tag" label="Availability" value={formatAvailability(product.availability)} />
              <SpecRow icon="cube" label="Weight" value={product.weightKg ? `${product.weightKg} kg` : null} />
              <SpecRow icon="award" label="Year" value={product.year ? String(product.year) : null} />
              <SpecRow icon="layers" label="Edition" value={product.editionInfo} />
              {product.credit && <SpecRow icon="image" label="Photograph" value={product.credit} />}
            </dl>
          </section>

          <PurchaseActions product={card} />

          <Link href={`/contact?work=${product.slug}`} className="work-contact-link">
            <Icon name="mail" className="work-contact-link__icon" />
            <span>Contact the studio about this work</span>
          </Link>

          <aside className="work-shipping" aria-label="Shipping and collection">
            <span className="work-shipping__icon" aria-hidden>
              <Icon name="cube" />
            </span>
            <div className="work-shipping__body">
              <h3 className="work-shipping__title">Shipping &amp; Collection</h3>
              <p className="work-shipping__text">{shippingText}</p>
              <Link href="/shipping" className="work-shipping__link">
                Shipping &amp; Delivery →
              </Link>
            </div>
          </aside>
        </div>
      </div>

      <ArtworkConsultation productId={product.id} productTitle={product.title} />

      {related.length > 0 && (
        <section className="work-related" aria-labelledby="work-related-heading">
          <p className="work-related__kicker">Discover More</p>
          <h2 id="work-related-heading" className="work-related__title">
            Explore Related Works
          </h2>
          <p className="work-related__subtitle">Discover other works from Simon Berger&apos;s collection.</p>
          <ProductGrid products={relatedCards} />
        </section>
      )}
    </article>
  );
}

function SpecRow({ icon, label, value }: { icon: string; label: string; value?: string | null }) {
  if (!value) return null;
  return (
    <div className="work-specs__row">
      <dt className="work-specs__label">
        <Icon name={icon} className="work-specs__icon" />
        <span>{label}</span>
      </dt>
      <dd className="work-specs__value">{value}</dd>
    </div>
  );
}
