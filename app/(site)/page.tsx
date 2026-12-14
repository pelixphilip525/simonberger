import Link from "next/link";
import { cached } from "@/lib/cache";
import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { cardInclude, toCard } from "@/lib/catalog";
import { aboutImages, getArchive } from "@/lib/archive";
import { mediaUrl } from "@/lib/files";
import { ProductGrid } from "@/components/product-card";
import { CollectionCard } from "@/components/collection-card";
import { HeroSlider } from "@/components/hero-slider";
import { ArtistFilmsSection } from "@/components/artist-films";
import { getHomeArtistFilms } from "@/lib/artist-films";
import { Button, SectionHeading } from "@/components/ui";
import { Icon } from "@/components/icons";
import { ProgressiveImage } from "@/components/progressive-image";

export const dynamic = "force-dynamic";

const trust = [
  ["award", "Original Artworks", "Authentic works from the studio archive."],
  ["globe", "Global Shipping", "Crated delivery, quoted before payment."],
  ["pen", "Bespoke Commissions", "A portrait developed from your photograph."],
  ["shieldCheck", "Secure Payment", "Recorded only after the transfer is verified."],
];

const collectionLines: Record<string, string> = {
  portraits: "Human presence in glass",
  sculptures: "Three-dimensional works",
  installations: "Site-specific and large-scale",
  "limited-works": "Editions, when the studio enters them",
};

const commissionCards = [
  {
    label: "01 — Inspiration",
    title: "Share Your Vision",
    text: "Share a photograph, personal story, or meaningful inspiration for your commissioned artwork.",
    src: "/images/commissions/inspiration.jpg",
    alt: "Hand holding a black-and-white reference portrait on a studio worktable",
  },
  {
    label: "02 — Composition",
    title: "Define the Artwork",
    text: "Explore the composition, scale, format and presentation of your bespoke piece.",
    src: "/images/commissions/composition.jpg",
    alt: "Portrait studies arranged at different scales on a planning sheet",
  },
  {
    label: "03 — Proposal",
    title: "Review Your Proposal",
    text: "Review your personalized proposal, artwork specifications and quotation before proceeding.",
    src: "/images/commissions/proposal.jpg",
    alt: "Artist fracturing laminated glass with a hammer in the studio",
  },
  {
    label: "04 — Realization",
    title: "Creation & Delivery",
    text: "Your vision takes shape in glass, with delivery arrangements coordinated for the completed artwork.",
    src: "/images/commissions/realization.jpg",
    alt: "Finished framed glass portrait carefully lifted from protective packaging",
  },
];

function getHomeCatalog() {
  return cached("catalog:home", 30_000, async () => {
    const [featured, collections, sphere] = await Promise.all([
      prisma.product.findMany({
        where: { published: true, featured: true, availability: { not: "ARCHIVED" } },
        include: cardInclude,
        orderBy: { sortOrder: "asc" },
        take: 4,
      }),
      prisma.collection.findMany({
        where: { published: true },
        orderBy: { sortOrder: "asc" },
        include: {
          products: {
            orderBy: { sortOrder: "asc" },
            take: 3,
            include: {
              product: {
                include: { images: { take: 1, orderBy: { sortOrder: "asc" } } },
              },
            },
          },
        },
      }),
      prisma.product.findUnique({
        where: { slug: "sphere" },
        include: { images: { take: 1, orderBy: { sortOrder: "asc" } } },
      }),
    ]);
    return { featured, collections, sphere };
  });
}

export default async function HomePage() {
  const [settings, { featured, collections, sphere }] = await Promise.all([getSettings(), getHomeCatalog()]);
  const archive = getArchive();
  const exhibitions = archive.filter((entry) => entry.kind === "exhibition" && entry.slug !== "exhibition-photographs").slice(0, 3);
  const installationImages = archive
    .filter((entry) => entry.kind === "public" || entry.kind === "architectural")
    .flatMap((entry) => entry.images.map((image) => ({
      src: image.src,
      alt: image.alt || entry.title,
    })))
    .slice(0, 3);
  const limitedFallback = [
    {
      src: mediaUrl("archive/WORKS/NOA_Simon-Berger_Tower_150-50-20cm_©Joerg-Haefeli_web.jpg"),
      alt: "Tower, a glass panel",
    },
    {
      src: mediaUrl("archive/WORKS/NOA_Simon-Berger_Tower_150-50-20cm_Detail_©Joerg-Haefeli_web.jpg"),
      alt: "Tower, detail of fractured glass",
    },
    {
      src: mediaUrl("archive/ARCHITECTURAL/Simon-Berger_Four-Icons-St-Regis-Venice_2025-credits-©St-Regis-Venice_011_Web.jpg"),
      alt: "Four Icons installation at St Regis Venice",
    },
  ];
  const images = aboutImages();
  const asideImage = sphere?.images[0]
    ? { src: mediaUrl(sphere.images[0].storageKey), alt: "Sphere, a glass sculpture" }
    : { src: mediaUrl("archive/WORKS/Jupiter_web.jpg"), alt: "Jupiter, a glass portrait" };
  // Static public files — App Router /media streams drop Content-Length and break mobile video/poster
  const wall = "/videos/hero-poster.png";
  const heroVideo = "/videos/hero.mp4";

  return (
    <>
      <HeroSlider image={{ src: wall, alt: "A framed glass portrait hanging on a sunlit wall" }} video={heroVideo}>
        <h1 className="whitespace-pre-line font-serif text-[clamp(2.85rem,4.8vw,4.85rem)] font-medium leading-[0.94] text-white">
          {settings.homepage.heroTitle}
        </h1>
        <p className="mt-6 max-w-[36rem] text-[clamp(1rem,0.95rem+0.3vw,1.1875rem)] leading-relaxed text-white/80">{settings.homepage.heroText}</p>
        <div className="mt-8 flex flex-col gap-3 min-[480px]:flex-row min-[480px]:flex-wrap min-[480px]:gap-4">
          <Button href="/works" size="lg">
            Explore the Collection <span aria-hidden>→</span>
          </Button>
          <Button href="/commissions/new" variant="outline" size="lg" className="border-white/50 bg-white/10 text-white hover:border-white hover:bg-white/20 hover:text-white">
            Commission a Portrait
          </Button>
        </div>
      </HeroSlider>

      <section className="trust-bar">
        <div className="trust-bar__inner page-shell">
          {trust.map(([icon, title, text]) => (
            <div key={title} className="trust-bar__item">
              <span className="trust-bar__icon" aria-hidden>
                <Icon name={icon} />
              </span>
              <div className="trust-bar__copy">
                <p className="trust-bar__title">{title}</p>
                <p className="trust-bar__text">{text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="page-shell py-[var(--section-y)]">
        <SectionHeading
          kicker="Featured works"
          title="Selected Artworks"
          action={
            <Link href="/works" className="shrink-0 text-sm text-teal">
              View All Works →
            </Link>
          }
        />
        <ProductGrid products={featured.map(toCard)} />
      </section>

      <section className="feature-split">
        <div className="feature-split__inner">
          <div className="feature-split__media">
            <ProgressiveImage
              src={images.materiality.src}
              alt={images.materiality.alt || "Simon Berger fracturing laminated glass with a hammer in the studio"}
              loading="lazy"
            />
          </div>
          <div className="feature-split__copy">
            <p className="feature-split__kicker">The Process</p>
            <h2 className="feature-split__title">From Impact to Image</h2>
            <p className="feature-split__lede">Where glass becomes a canvas, and fracture becomes a language.</p>
            <div className="feature-split__body">
              <p>
                Swiss contemporary artist Simon Berger redefines the boundaries of glass as an artistic medium. Replacing
                the traditional brush with a hammer, he creates intricate portraits and sculptural works through carefully
                controlled impacts on laminated safety glass.
              </p>
              <p>
                Each strike leaves an irreversible mark. Through the arrangement and density of fractures, light and shadow
                begin to take shape. What appears at close range as an abstract network of cracks gradually reveals the
                contours, expressions and presence of a human face.
              </p>
              <p>
                At the heart of Berger&apos;s practice lies a compelling paradox: an act associated with destruction becomes
                an instrument of creation. As light shifts and the viewer changes perspective, the work reveals new
                dimensions — inviting reflection on the delicate relationship between fragility, strength and perception.
              </p>
            </div>
            <Link href="/process" className="feature-split__link">
              Discover the Process
              <Icon name="arrow" className="feature-split__link-icon" />
            </Link>
          </div>
        </div>
      </section>

      <section className="page-shell artist-films-home">
        <ArtistFilmsSection films={getHomeArtistFilms()} />
      </section>

      <section className="commission-feature">
        <div className="commission-feature__inner">
          <div className="commission-feature__editorial">
            <p className="commission-feature__kicker">Custom Commissions</p>
            <h2 className="commission-feature__title">Your Portrait in Glass</h2>
            <p className="commission-feature__lede">A personal story, transformed into a singular work of art.</p>
            <p className="commission-feature__intro">
              Commission a bespoke glass artwork inspired by a meaningful photograph, a cherished memory, or your own
              creative vision. Discover how your inspiration becomes a distinctive artistic expression through light,
              texture and fractured glass.
            </p>

            <div className="commission-journey">
              <div className="commission-journey__head">
                <h3 className="commission-journey__title">Commission Journey</h3>
              </div>
              <ol className="commission-journey__list">
                {commissionCards.map((card) => (
                  <li key={card.label} className="commission-journey__item">
                    <div className="commission-journey__rail" aria-hidden>
                      <span className="commission-journey__badge">{card.label.slice(0, 2)}</span>
                    </div>
                    <article className="commission-journey__card">
                      <div className="commission-journey__media">
                        <ProgressiveImage
                          src={card.src}
                          alt={card.alt}
                          loading="lazy"
                          sizes="(min-width: 900px) 12vw, 140px"
                        />
                      </div>
                      <div className="commission-journey__body">
                        <h4 className="commission-journey__card-title">{card.title}</h4>
                        <p className="commission-journey__card-text">{card.text}</p>
                      </div>
                    </article>
                  </li>
                ))}
              </ol>
            </div>

            <div className="commission-feature__cta">
              <Link href="/commissions/new" className="commission-feature__button">
                Start a Commission
                <Icon name="arrow" className="commission-feature__button-icon" />
              </Link>
            </div>
          </div>

          <div className="commission-feature__aside">
            <ProgressiveImage src={asideImage.src} alt={asideImage.alt} loading="lazy" />
          </div>
        </div>
      </section>

      <section className="page-shell py-[var(--page-pad-x)]">
        <SectionHeading
          kicker="Explore by collection"
          title="Curated Collections"
          action={<Link href="/collections" className="shrink-0 text-sm text-teal">View All Collections →</Link>}
        />
        <div className="grid gap-4 md:grid-cols-2 min-[1440px]:grid-cols-4">
          {collections.map((collection) => {
            const productImages = collection.products
              .map((entry) => {
                const image = entry.product.images[0];
                if (!image) return null;
                return {
                  src: mediaUrl(image.storageKey),
                  alt: image.alt || entry.product.title,
                };
              })
              .filter((image): image is { src: string; alt: string } => Boolean(image));

            const coverImage = collection.coverKey
              ? [{ src: mediaUrl(collection.coverKey), alt: collection.title }]
              : [];

            const slides =
              productImages.length >= 3
                ? productImages.slice(0, 3)
                : collection.slug === "installations"
                  ? installationImages
                  : collection.slug === "limited-works"
                    ? limitedFallback
                    : [...productImages, ...coverImage, ...installationImages]
                        .filter((image, index, list) => list.findIndex((item) => item.src === image.src) === index)
                        .slice(0, 3);

            return (
              <CollectionCard
                key={collection.id}
                href={`/collections/${collection.slug}`}
                title={collection.title}
                line={collectionLines[collection.slug]}
                images={slides}
              />
            );
          })}
        </div>
      </section>

      {/* <section className="page-shell grid items-center gap-10 py-[var(--section-y)] lg:grid-cols-[0.8fr_1.2fr]">
        <img src={images.portrait.src} alt={images.portrait.alt} className="w-full object-cover" />
        <div>
          <p className="text-[11px] uppercase tracking-[0.22em] text-stone">The artist</p>
          <h2 className="mt-3 font-serif text-[clamp(2rem,1.4rem+2vw,3rem)]">{settings.brand.name}</h2>
          <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-stone">{settings.homepage.artistText}</p>
          {images.portrait.credit && <p className="mt-3 text-xs text-stone">Photograph: {images.portrait.credit}</p>}
          <div className="mt-6">
            <Button href="/about" variant="outline">About the Artist</Button>
          </div>
        </div>
      </section> */}

      <section className="page-shell py-[var(--page-pad-x)]">
        <SectionHeading kicker="Selected exhibitions" title="From the Archive" action={<Link href="/exhibitions" className="shrink-0 text-sm text-teal">All exhibitions</Link>} />
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {exhibitions.map((entry) => (
            <Link key={entry.slug} href={`/exhibitions/${entry.slug}`} className="block">
              {entry.images[0]?.src ? (
                <ProgressiveImage
                  src={entry.images[0].src}
                  alt={entry.images[0].alt || entry.title}
                  className="aspect-[4/3] w-full object-cover"
                  loading="lazy"
                />
              ) : null}
              <h3 className="mt-3 font-serif text-2xl">{entry.title}</h3>
              {entry.credit && <p className="mt-1 text-xs text-stone">Photograph: {entry.credit}</p>}
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
