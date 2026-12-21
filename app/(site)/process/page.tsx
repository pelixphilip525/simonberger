import Link from "next/link";
import { aboutImages, processImages } from "@/lib/archive";
import { getProcessArtistFilms } from "@/lib/artist-films";
import { Icon } from "@/components/icons";
import { ProcessGallery, type ProcessPhoto } from "@/components/process-gallery";

export const revalidate = 3600;
export const preferredRegion = "sin1";
export const metadata = {
  title: "Process",
  description: "From Impact to Image — Simon Berger's controlled glass-fracturing process in the studio.",
};

const editorialCaptions = [
  "Controlled impact on glass.",
  "A moment of concentration in the studio.",
  "Working at an architectural scale.",
  "Preparing the glass surface.",
  "Handling materials in the workshop.",
  "Examining the emerging composition.",
  "Inside the artist’s studio.",
  "Exploring the physical properties of glass.",
  "Preparing a glass panel.",
  "A portrait of the artist in his workspace.",
  "Marking the glass surface.",
  "Studio materials and working tools.",
  "Working on a large-format glass panel.",
  "Glass panels awaiting further work.",
  "A composition emerging through fractures.",
  "Detail of fractured glass in studio light.",
];

export default async function ProcessPage() {
  const images = processImages();
  const about = aboutImages();
  const rawGallery = [about.materiality, ...images];

  const photos: ProcessPhoto[] = rawGallery.map((item, index) => {
    const baseCaption = editorialCaptions[index % editorialCaptions.length];
    return {
      src: item.src,
      alt: item.credit ? `${baseCaption} Photograph: ${item.credit}` : baseCaption,
      caption: item.credit ? `${baseCaption} — Photograph: ${item.credit}` : baseCaption,
    };
  });

  return (
    <div className="process-page page-shell">
      <header className="process-hero">
        <div className="process-hero__left">
          <p className="process-hero__kicker">
            <span>Process</span>
            <span className="process-hero__rule" aria-hidden />
          </p>
          <h1 className="process-hero__title">From Impact to Image</h1>
          <p className="process-hero__lede">
            The image is not painted onto the glass. It is drawn into it through controlled strikes.
          </p>
        </div>

        <div className="process-hero__right">
          <p>
            Through a precise and physical process, Simon Berger transforms glass into a medium of artistic expression.
            Each controlled impact creates fractures that gradually define light, shadow, and form.
          </p>
          <p>
            Seen up close, the surface appears as an intricate network of cracks. From a distance, these individual
            marks resolve into recognizable faces and figures, revealing the delicate relationship between material,
            perception, and human expression.
          </p>
          <p>
            Light completes the image, allowing the artwork to change with its surroundings and the viewer&apos;s
            perspective.
          </p>
        </div>
      </header>

      <ProcessGallery photos={photos} films={getProcessArtistFilms()} />

      <section className="process-banner" aria-labelledby="process-banner-heading">
        <div className="process-banner__texture" aria-hidden />
        <div className="process-banner__content">
          <h2 id="process-banner-heading" className="process-banner__title">
            Commission a Portrait
          </h2>
          <p className="process-banner__text">
            A unique work in glass, created through Simon Berger&apos;s distinctive process.
          </p>
          <Link href="/commissions/new" className="process-banner__cta">
            <span>Commission a Work</span>
            <Icon name="arrow" className="process-banner__arrow" />
          </Link>
        </div>
      </section>
    </div>
  );
}
