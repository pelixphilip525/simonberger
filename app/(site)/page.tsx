import Link from "next/link";
import { cached } from "@/lib/cache";
import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { cardListInclude, toCard } from "@/lib/catalog";
import { withCataloguePricing } from "@/lib/catalog-pricing";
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
import { AcquisitionBenefitsSection } from "@/components/acquisition-benefits-section";
import { HomeAdModal } from "@/components/home-ad-modal";
import { getSession } from "@/lib/auth";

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

const commissionSteps = [
  {
    number: "01",
    icon: "image" as const,
    title: "Share Your Vision",
    text: "Begin with a photograph, memory or personal inspiration.",
  },
  {
    number: "02",
    icon: "slidersHorizontal" as const,
    title: "Define the Artwork",
    text: "Explore your preferred material, scale and presentation.",
  },
  {
    number: "03",
    icon: "fileCheck" as const,
    title: "Review Your Proposal",
    text: "Receive a personalized proposal and quotation.",
  },
  {
    number: "04",
    icon: "packageCheck" as const,
    title: "Creation & Delivery",
    text: "Your vision takes shape in glass, with delivery arrangements coordinated for the completed artwork.",
  },
];

const HOME_WORK_SLUGS = [
  "jupiter",
  "vulcanus",
  "neptune",
  "untitled-h9j2",
  "untitled-q8g6",
  "untitled-y7n5",
  "untitled-556",
  "femme-sans-bracelet",
] as const;

function getHomeCatalog() {
  return cached("catalog:home:portraits", 30_000, async () => {
    const [rows, collections] = await Promise.all([
      prisma.product.findMany({
        where: { published: true, slug: { in: [...HOME_WORK_SLUGS] }, availability: { not: "ARCHIVED" } },
        include: cardListInclude,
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
    ]);
    const order = new Map<string, number>(HOME_WORK_SLUGS.map((slug, index) => [slug, index]));
    const featured = rows.sort((a, b) => (order.get(a.slug) ?? 99) - (order.get(b.slug) ?? 99));
    return { featured, collections };
  });
}

export default async function HomePage() {
  const [settings, { featured, collections }, session] = await Promise.all([
    getSettings(),
    getHomeCatalog(),
    getSession(),
  ]);
  const featuredCards = await withCataloguePricing(featured.map(toCard), session?.id ?? null);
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
      src: mediaUrl("archive/WORKS/NOA_Simon-Berger_Tower_150-50-20cm_©Joerg-Haefeli_web.webp"),
      alt: "Tower, a glass panel",
    },
    {
      src: mediaUrl("archive/WORKS/NOA_Simon-Berger_Tower_150-50-20cm_Detail_©Joerg-Haefeli_web.webp"),
      alt: "Tower, detail of fractured glass",
    },
    {
      src: mediaUrl("archive/ARCHITECTURAL/Simon-Berger_Four-Icons-St-Regis-Venice_2025-credits-©St-Regis-Venice_011_Web.webp"),
      alt: "Four Icons installation at St Regis Venice",
    },
  ];
  const images = aboutImages();
  const asideImage = {
    src: mediaUrl("archive/WORKS/Jupiter_portrait_crop.webp"),
    alt: "Jupiter, a glass portrait formed by fractured laminated glass",
  };
  const asideCaption = "Glass Portrait · Jupiter";
  // Static public files — App Router /media streams drop Content-Length and break mobile video/poster
  const wall = "/videos/hero-poster.webp";
  const heroVideo = { webm: "/videos/hero.webm", mp4: "/videos/hero.mp4" };

  return (
    <div className="home-page">
      <link rel="preload" as="image" href="/videos/hero-poster.webp" />
      <HomeAdModal signedIn={Boolean(session)} />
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

      <AcquisitionBenefitsSection />

      <section className="home-band home-band--cream">
        <div className="page-shell home-band__inner">
          <SectionHeading
            kicker="Featured works"
            title="Selected Artworks"
            action={
              <Link href="/works" prefetch={false} className="shrink-0 text-sm text-teal">
                View All Works →
              </Link>
            }
          />
          <ProductGrid products={featuredCards} />
        </div>
      </section>

      <section className="feature-split home-band home-band--warm">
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
            <Link href="/process" prefetch={false} className="feature-split__link">
              Discover the Process
              <Icon name="arrow" className="feature-split__link-icon" />
            </Link>
          </div>
        </div>
      </section>

      <section className="home-band home-band--cream">
        <div className="page-shell artist-films-home home-band__inner">
          <ArtistFilmsSection films={getHomeArtistFilms()} />
        </div>
      </section>

      <section className="commission-feature home-band home-band--warm">
        <div className="commission-feature__inner">
          <div className="commission-feature__editorial">
            <div className="commission-feature__intro-block">
              <p className="commission-feature__kicker">Custom Commissions</p>
              <h2 className="commission-feature__title">Your Portrait in Glass</h2>
              <p className="commission-feature__lede">Some memories deserve more than a photograph.</p>
              <p className="commission-feature__intro">
                Transform a meaningful photograph, a cherished memory or someone important to you into an original work
                of art. Through carefully controlled impact, Simon Berger reveals a new form of expression within glass
                — one that changes with light, distance and perspective.
              </p>
              <p className="commission-feature__intro commission-feature__intro--follow">
                Discover the possibility of creating an artwork that carries your own story.
              </p>
            </div>

            <div className="commission-feature__cta">
              <Link href="/commissions/new" prefetch={false} className="commission-feature__button">
                Start Your Commission
                <Icon name="arrowRight" className="commission-feature__button-icon" />
              </Link>
              <p className="commission-feature__reassure">
                <Icon name="shieldCheck" className="commission-feature__reassure-icon" />
                <span>Share your vision. Receive a personalized proposal before committing.</span>
              </p>
            </div>

            <div className="commission-journey">
              <div className="commission-journey__head">
                <h3 className="commission-journey__title">Your Commission Journey</h3>
              </div>
              <ol className="commission-journey__list">
                {commissionSteps.map((step) => (
                  <li key={step.number} className="commission-journey__item">
                    <span className="commission-journey__icon" aria-hidden>
                      <Icon name={step.icon} className="commission-journey__glyph" />
                    </span>
                    <div className="commission-journey__body">
                      <h4 className="commission-journey__card-title">{step.title}</h4>
                      <p className="commission-journey__card-text">{step.text}</p>
                    </div>
                    <span className="commission-journey__number" aria-hidden>
                      {step.number}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          </div>

          <div className="commission-feature__aside">
            <figure className="commission-feature__figure">
              <div className="commission-feature__media">
                <ProgressiveImage src={asideImage.src} alt={asideImage.alt} loading="lazy" sizes="(min-width: 900px) 42vw, 100vw" />
              </div>
              <figcaption className="commission-feature__caption">{asideCaption}</figcaption>
            </figure>

            <div className="commission-feature__story">
              <h3 className="commission-feature__story-title">Your Story. An Original Work of Art.</h3>
              <p className="commission-feature__story-text">
                Through light, texture and fractured glass, personal inspiration becomes a distinctive artistic
                expression.
              </p>
              <Link href="/commissions" prefetch={false} className="commission-feature__story-link">
                Discover the Possibilities
                <Icon name="arrowRight" className="commission-feature__story-icon" />
              </Link>
            </div>

            <div className="commission-feature__benefits">
              <div className="commission-feature__benefit">
                <Icon name="fingerprint" className="commission-feature__benefit-icon" />
                <div>
                  <p className="commission-feature__benefit-title">Personal Expression</p>
                  <p className="commission-feature__benefit-text">Inspired by your story.</p>
                </div>
              </div>
              <div className="commission-feature__benefit">
                <Icon name="messageCircle" className="commission-feature__benefit-icon" />
                <div>
                  <p className="commission-feature__benefit-title">Individual Consultation</p>
                  <p className="commission-feature__benefit-text">A personalized proposal.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="home-band home-band--ivory">
        <div className="page-shell home-band__inner">
          <SectionHeading
            kicker="Explore by collection"
            title="Curated Collections"
            action={<Link href="/collections" prefetch={false} className="shrink-0 text-sm text-teal">View All Collections →</Link>}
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

      <section className="home-band home-band--cream">
        <div className="page-shell home-band__inner">
          <SectionHeading kicker="Selected exhibitions" title="From the Archive" action={<Link href="/exhibitions" prefetch={false} className="shrink-0 text-sm text-teal">All exhibitions</Link>} />
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {exhibitions.map((entry) => (
              <Link key={entry.slug} href={`/exhibitions/${entry.slug}`} prefetch={false} className="block">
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
        </div>
      </section>
    </div>
  );
}
