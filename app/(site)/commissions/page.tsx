import Link from "next/link";
import { prisma } from "@/lib/db";
import { mediaUrl } from "@/lib/files";
import { Icon } from "@/components/icons";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Commissions",
  description:
    "Commission a bespoke glass artwork inspired by a meaningful photograph, memory, or creative vision.",
};

const journey = [
  {
    num: "01",
    title: "Share Your Vision",
    text: "Share a photograph, personal story, or meaningful inspiration for your commissioned artwork.",
    src: "/images/commissions/inspiration.jpg",
    alt: "Hand holding a black-and-white reference portrait on a studio worktable",
  },
  {
    num: "02",
    title: "Define the Artwork",
    text: "Explore the composition, scale, format and presentation of your bespoke piece.",
    src: "/images/commissions/composition.jpg",
    alt: "Portrait studies arranged at different scales on a planning sheet",
  },
  {
    num: "03",
    title: "Review Your Proposal",
    text: "Review your personalized proposal, artwork specifications and quotation before proceeding.",
    src: "/images/commissions/proposal.jpg",
    alt: "Artist fracturing laminated glass with a hammer in the studio",
  },
  {
    num: "04",
    title: "Creation & Delivery",
    text: "Your vision takes shape in glass, with delivery arrangements coordinated for the completed artwork.",
    src: "/images/commissions/realization.jpg",
    alt: "Finished framed glass portrait carefully lifted from protective packaging",
  },
] as const;

export default async function CommissionsPage() {
  const sphere = await prisma.product.findUnique({
    where: { slug: "sphere" },
    include: { images: { take: 1, orderBy: { sortOrder: "asc" } } },
  });
  const aside = sphere?.images[0]
    ? { src: mediaUrl(sphere.images[0].storageKey), alt: "Sphere, a glass sculpture" }
    : { src: mediaUrl("archive/WORKS/Jupiter_web.jpg"), alt: "Jupiter, a glass portrait" };

  return (
    <div className="commissions-page">
      <div className="commissions-layout">
        <div className="commissions-left">
          <header className="commissions-hero">
            <p className="commissions-hero__kicker">Custom Commissions</p>
            <h1 className="commissions-hero__title">Your Portrait in Glass</h1>
            <p className="commissions-hero__lede">
              A personal story, transformed into a singular work of art.
            </p>
            <p className="commissions-hero__intro">
              Commission a bespoke glass artwork inspired by a meaningful photograph, a cherished
              memory, or your own creative vision. Discover how your inspiration becomes a
              distinctive artistic expression through light, texture and fractured glass.
            </p>
          </header>

          <section className="commissions-journey" aria-labelledby="commissions-journey-title">
            <div className="commissions-journey__head">
              <h2 id="commissions-journey-title" className="commissions-journey__title">
                Commission Journey
              </h2>
            </div>

            <ol className="commissions-journey__list">
              {journey.map((step, index) => (
                <li key={step.num} className="commissions-journey__item">
                  <div className="commissions-journey__rail" aria-hidden>
                    <span className="commissions-journey__badge">{step.num}</span>
                    {index < journey.length - 1 ? (
                      <span className="commissions-journey__connector">
                        <Icon name="arrow" className="commissions-journey__arrow" />
                      </span>
                    ) : null}
                  </div>
                  <article className="commissions-journey__card">
                    <div className="commissions-journey__media">
                      <img src={step.src} alt={step.alt} loading="lazy" decoding="async" />
                    </div>
                    <div className="commissions-journey__body">
                      <h3 className="commissions-journey__card-title">{step.title}</h3>
                      <p className="commissions-journey__card-text">{step.text}</p>
                    </div>
                  </article>
                </li>
              ))}
            </ol>
          </section>

          <div className="commissions-cta">
            <Link href="/commissions/new" className="commissions-cta__button">
              <span>Start a Commission</span>
              <Icon name="arrow" className="commissions-cta__icon" />
            </Link>
          </div>
        </div>

        <aside className="commissions-aside">
          <img src={aside.src} alt={aside.alt} loading="eager" decoding="async" />
        </aside>
      </div>
    </div>
  );
}
