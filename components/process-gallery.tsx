"use client";

import { useCallback, useEffect, useState } from "react";
import { Icon } from "@/components/icons";

export type ProcessPhoto = {
  src: string;
  alt: string;
  caption: string;
};

export function ProcessGallery({ photos }: { photos: ProcessPhoto[] }) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const close = useCallback(() => setActiveIndex(null), []);
  const prev = useCallback(() => {
    setActiveIndex((i) => (i === null ? null : (i - 1 + photos.length) % photos.length));
  }, [photos.length]);
  const next = useCallback(() => {
    setActiveIndex((i) => (i === null ? null : (i + 1) % photos.length));
  }, [photos.length]);

  useEffect(() => {
    if (activeIndex === null) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
      else if (event.key === "ArrowLeft") prev();
      else if (event.key === "ArrowRight") next();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [activeIndex, close, prev, next]);

  const beforeCount = Math.min(6, photos.length);
  const beforePhotos = photos.slice(0, beforeCount);
  const featuredPhotos = photos.slice(beforeCount, beforeCount + 3);
  const afterPhotos = photos.slice(beforeCount + 3);

  // Mark trailing items so 3-column desktop rows (using a 6-track grid) never leave an orphan slot.
  const trailingWideCount =
    afterPhotos.length >= 4 && afterPhotos.length % 3 === 1
      ? 4
      : afterPhotos.length >= 2 && afterPhotos.length % 3 === 2
        ? 2
        : 0;
  const wideStartIndex = afterPhotos.length - trailingWideCount;

  const renderFigure = (photo: ProcessPhoto, index: number, wide = false) => (
    <figure key={photo.src} className={`process-figure${wide ? " process-figure--wide" : ""}`}>
      <button
        type="button"
        className="process-figure__trigger"
        onClick={() => setActiveIndex(index)}
        aria-label={`Inspect photograph: ${photo.caption}`}
      >
        <img
          src={photo.src}
          alt={photo.alt}
          loading={index < 3 ? "eager" : "lazy"}
          decoding="async"
          sizes={wide ? "(min-width: 1024px) 50vw, 100vw" : "(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"}
        />
        <span className="process-figure__expand" aria-hidden>
          <Icon name="expand" />
        </span>
      </button>
      <figcaption className="process-figure__caption">{photo.caption}</figcaption>
    </figure>
  );

  const activePhoto = activeIndex !== null ? photos[activeIndex] : null;

  return (
    <>
      <section className="process-gallery" aria-label="Studio process photographs">
        {beforePhotos.length > 0 && (
          <div className="process-grid">
            {beforePhotos.map((photo, idx) => renderFigure(photo, idx))}
          </div>
        )}

        <div className="process-after">
          <div className="process-editorial-row">
            {featuredPhotos[0] && renderFigure(featuredPhotos[0], beforeCount)}
            {featuredPhotos[1] && renderFigure(featuredPhotos[1], beforeCount + 1)}

            <aside className="process-statement" aria-label="Artistic process overview">
              <h2 className="process-statement__title">A Controlled Process of Fracture</h2>
              <p className="process-statement__text">
                Each impact is a decision. Through the arrangement of individual fractures, light and shadow gradually
                reveal an image — not in spite of the cracks, but because of them.
              </p>
              <p className="process-statement__text">
                The material itself becomes part of the composition, inviting the viewer to experience the relationship
                between fragility, strength, and perception.
              </p>
              <span className="process-statement__rule" aria-hidden />
            </aside>

            {featuredPhotos[2] && renderFigure(featuredPhotos[2], beforeCount + 2)}
          </div>

          {afterPhotos.length > 0 && (
            <div className="process-grid process-grid--after">
              {afterPhotos.map((photo, idx) =>
                renderFigure(photo, beforeCount + featuredPhotos.length + idx, trailingWideCount > 0 && idx >= wideStartIndex),
              )}
            </div>
          )}
        </div>
      </section>

      {activePhoto && activeIndex !== null && (
        <div
          className="process-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={activePhoto.caption}
          onClick={close}
        >
          <button type="button" className="process-lightbox__close" aria-label="Close photograph" onClick={close}>
            <Icon name="close" />
          </button>

          {photos.length > 1 && (
            <>
              <button
                type="button"
                className="process-lightbox__nav process-lightbox__nav--prev"
                aria-label="Previous photograph"
                onClick={(event) => {
                  event.stopPropagation();
                  prev();
                }}
              >
                <Icon name="chevronLeft" />
              </button>
              <button
                type="button"
                className="process-lightbox__nav process-lightbox__nav--next"
                aria-label="Next photograph"
                onClick={(event) => {
                  event.stopPropagation();
                  next();
                }}
              >
                <Icon name="chevronRight" />
              </button>
            </>
          )}

          <div className="process-lightbox__stage" onClick={(event) => event.stopPropagation()}>
            <img src={activePhoto.src} alt={activePhoto.alt} className="process-lightbox__img" />
            <div className="process-lightbox__meta">
              <p className="process-lightbox__caption">{activePhoto.caption}</p>
              <span className="process-lightbox__counter">
                {activeIndex + 1} / {photos.length}
              </span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
