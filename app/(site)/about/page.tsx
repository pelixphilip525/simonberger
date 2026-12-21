import Link from "next/link";
import { aboutImages } from "@/lib/archive";
import { getAboutArtistFilms } from "@/lib/artist-films";
import { ArtistFilmsSection } from "@/components/artist-films";
import { Icon } from "@/components/icons";
import { ProgressiveImage } from "@/components/progressive-image";

export const revalidate = 3600;
export const preferredRegion = "sin1";
export const metadata = {
  title: "About",
  description: "About Simon Berger — contemporary glass portraits and sculptures created through controlled impact.",
};

const philosophyCards = [
  {
    icon: "hammer",
    title: "Controlled Impact",
    text: "Each carefully considered strike contributes to the composition. Individual fractures become the marks through which form, detail and expression emerge.",
  },
  {
    icon: "layers",
    title: "Material & Fracture",
    text: "Glass becomes both the medium and an essential part of the image. Its fragility and fractured structure define the character of the finished work.",
  },
  {
    icon: "sun",
    title: "Light & Perception",
    text: "The interaction between light, distance and fractured glass allows the image to shift with the viewer’s perspective, revealing different qualities with every encounter.",
  },
] as const;

export default function AboutPage() {
  const images = aboutImages();
  const films = getAboutArtistFilms();

  return (
    <div className="about-page page-shell">
      <header className="about-intro">
        <p className="about-intro__kicker">
          <span>Studio · About the Artist</span>
          <span className="about-intro__rule" aria-hidden />
        </p>
        <h1 className="about-intro__title">About the Artist</h1>
      </header>

      <section className="about-profile" aria-labelledby="about-artist-name">
        <figure className="about-portrait">
          <div className="about-portrait__frame">
            <ProgressiveImage src={images.portrait.src} alt={images.portrait.alt} loading="eager" />
          </div>
          {images.portrait.credit && (
            <figcaption className="about-portrait__credit">Photograph: {images.portrait.credit}</figcaption>
          )}
        </figure>

        <div className="about-bio">
          <h2 id="about-artist-name" className="about-bio__name">
            Simon Berger
          </h2>
          <p className="about-bio__lede">Between fragility and strength, destruction and creation.</p>
          <span className="about-bio__rule" aria-hidden />

          <div className="about-bio__copy">
            <p>
              Simon Berger transforms glass into an extraordinary medium of artistic expression. Working with a hammer
              rather than a conventional brush, he creates portraits and sculptural forms through carefully controlled
              impacts, revealing images within the fractured material itself.
            </p>
            <p>
              His artistic language emerges from the interplay of precision, fracture, light and shadow. Viewed closely,
              the glass reveals an intricate network of individual marks. From a distance, these fragments converge into
              recognizable faces and forms, transforming apparent destruction into an act of creation.
            </p>
            <p>
              Glass, a material commonly associated with transparency and fragility, becomes a powerful vehicle for
              exploring human expression. The image changes with light, distance and perspective, inviting the viewer to
              discover new details with every encounter.
            </p>
            <p>
              Through this distinctive approach, Berger challenges conventional ideas of portraiture, sculpture and the
              boundaries of artistic materials.
            </p>
          </div>

          <div className="about-bio__actions">
            <Link href="/process" className="about-btn about-btn--primary">
              <span>Explore the Process</span>
              <Icon name="arrow" className="about-btn__arrow" />
            </Link>
            <Link href="/exhibitions" className="about-btn about-btn--secondary">
              <span>View Exhibitions</span>
              <Icon name="arrow" className="about-btn__arrow" />
            </Link>
          </div>
        </div>
      </section>

      <ArtistFilmsSection films={films} />

      <section className="about-philosophy" aria-labelledby="about-philosophy-heading">
        <p className="about-philosophy__kicker">Artistic Philosophy</p>
        <h2 id="about-philosophy-heading" className="about-philosophy__title">
          An Artistic Language of Glass
        </h2>
        <p className="about-philosophy__lede">
          Three interconnected elements shape Berger&apos;s distinctive approach to artistic expression.
        </p>

        <div className="about-philosophy__grid">
          {philosophyCards.map((card) => (
            <article key={card.title} className="about-philosophy__card">
              <span className="about-philosophy__icon" aria-hidden>
                <Icon name={card.icon} />
              </span>
              <h3 className="about-philosophy__card-title">{card.title}</h3>
              <p className="about-philosophy__card-text">{card.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="about-archive" aria-labelledby="about-archive-heading">
        <h2 id="about-archive-heading" className="about-archive__title">
          The Studio Archive
        </h2>
        <div className="about-archive__body">
          <p>Discover a curated collection of artworks, studio photography, exhibitions and artistic projects.</p>
          <p>
            The works presented on this website are drawn from the studio image archive. Artwork specifications, pricing
            and availability are published where confirmed by the studio.
          </p>
        </div>
        <div className="about-archive__action">
          <Link href="/collections" className="about-archive__link">
            <span>Explore the Collection</span>
            <Icon name="arrow" className="about-archive__arrow" />
          </Link>
        </div>
      </section>

      <section className="about-banner" aria-labelledby="about-banner-heading">
        <div className="about-banner__texture" aria-hidden />
        <div className="about-banner__content">
          <h2 id="about-banner-heading" className="about-banner__title">
            Your Story, Transformed in Glass
          </h2>
          <p className="about-banner__text">
            Discover the possibilities of a personal commission, inspired by your photograph, story or creative vision.
          </p>
          <Link href="/commissions/new" className="about-banner__cta">
            <span>Commission a Work</span>
            <Icon name="arrow" className="about-banner__arrow" />
          </Link>
        </div>
      </section>
    </div>
  );
}
