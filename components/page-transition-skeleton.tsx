/**
 * Instant route fallback while the server finishes the page payload.
 * Use a layout variant that matches the destination page — never a generic
 * product-card grid on editorial/form pages.
 */
export type PageSkeletonVariant = "editorial" | "catalog" | "covers" | "split" | "form" | "journey" | "gallery";

export function PageTransitionSkeleton({
  title,
  kicker = "Studio",
  variant = "editorial",
  lede,
}: {
  title?: string;
  kicker?: string;
  variant?: PageSkeletonVariant;
  lede?: string;
}) {
  return (
    <div className={`page-shell page-transition-skeleton page-transition-skeleton--${variant}`} aria-busy="true" aria-live="polite">
      <header className="page-hero">
        <p className="page-hero__kicker">
          <span>{kicker}</span>
          <span className="page-hero__rule" aria-hidden />
        </p>
        {title ? <h1 className="page-hero__title">{title}</h1> : null}
        {lede ? <p className="page-hero__text">{lede}</p> : null}
        {!lede ? (
          <div className="page-transition-skeleton__lines" aria-hidden>
            <span className="page-transition-skeleton__line page-transition-skeleton__line--title" />
            <span className="page-transition-skeleton__line page-transition-skeleton__line--lg" />
            <span className="page-transition-skeleton__line" />
          </div>
        ) : null}
      </header>

      {variant === "catalog" ? <CatalogBody /> : null}
      {variant === "covers" ? <CoversBody /> : null}
      {variant === "split" ? <SplitBody /> : null}
      {variant === "form" ? <FormBody /> : null}
      {variant === "journey" ? <JourneyBody /> : null}
      {variant === "gallery" ? <GalleryBody /> : null}
      {variant === "editorial" ? <EditorialBody /> : null}

      <span className="sr-only">Loading page content</span>
    </div>
  );
}

function CatalogBody() {
  return (
    <div className="page-transition-skeleton__grid" aria-hidden>
      {Array.from({ length: 8 }, (_, index) => (
        <div key={index} className="page-transition-skeleton__card">
          <div className="page-transition-skeleton__media page-transition-skeleton__media--square" />
          <span className="page-transition-skeleton__line page-transition-skeleton__line--title" />
          <span className="page-transition-skeleton__line page-transition-skeleton__line--sm" />
        </div>
      ))}
    </div>
  );
}

function CoversBody() {
  return (
    <div className="page-transition-skeleton__covers" aria-hidden>
      {Array.from({ length: 4 }, (_, index) => (
        <div key={index} className="page-transition-skeleton__cover" />
      ))}
    </div>
  );
}

function SplitBody() {
  return (
    <div className="page-transition-skeleton__split" aria-hidden>
      <div className="page-transition-skeleton__portrait" />
      <div className="page-transition-skeleton__copy">
        <span className="page-transition-skeleton__line page-transition-skeleton__line--title" />
        <span className="page-transition-skeleton__line page-transition-skeleton__line--lg" />
        <span className="page-transition-skeleton__line" />
        <span className="page-transition-skeleton__line" />
        <span className="page-transition-skeleton__line page-transition-skeleton__line--sm" />
      </div>
    </div>
  );
}

function FormBody() {
  return (
    <div className="page-transition-skeleton__form" aria-hidden>
      <div className="page-transition-skeleton__form-copy">
        <span className="page-transition-skeleton__line page-transition-skeleton__line--lg" />
        <span className="page-transition-skeleton__line" />
        <span className="page-transition-skeleton__line page-transition-skeleton__line--sm" />
      </div>
      <div className="page-transition-skeleton__form-fields">
        {Array.from({ length: 5 }, (_, index) => (
          <span key={index} className="page-transition-skeleton__field" />
        ))}
      </div>
    </div>
  );
}

function JourneyBody() {
  return (
    <div className="page-transition-skeleton__journey" aria-hidden>
      {Array.from({ length: 4 }, (_, index) => (
        <div key={index} className="page-transition-skeleton__step">
          <div className="page-transition-skeleton__step-media" />
          <div className="page-transition-skeleton__step-copy">
            <span className="page-transition-skeleton__line page-transition-skeleton__line--title" />
            <span className="page-transition-skeleton__line" />
            <span className="page-transition-skeleton__line page-transition-skeleton__line--sm" />
          </div>
        </div>
      ))}
    </div>
  );
}

function GalleryBody() {
  return (
    <div className="page-transition-skeleton__gallery" aria-hidden>
      {Array.from({ length: 6 }, (_, index) => (
        <div key={index} className="page-transition-skeleton__figure">
          <div className="page-transition-skeleton__media page-transition-skeleton__media--photo" />
          <span className="page-transition-skeleton__line page-transition-skeleton__line--sm" />
        </div>
      ))}
    </div>
  );
}

function EditorialBody() {
  return (
    <div className="page-transition-skeleton__editorial" aria-hidden>
      <span className="page-transition-skeleton__line page-transition-skeleton__line--lg" />
      <span className="page-transition-skeleton__line" />
      <span className="page-transition-skeleton__line" />
      <span className="page-transition-skeleton__line page-transition-skeleton__line--sm" />
      <div className="page-transition-skeleton__band" />
    </div>
  );
}
