"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/icons";
import { ProgressiveImage } from "@/components/progressive-image";
import type { ArtistFilm } from "@/lib/artist-films";

export type ProcessPhoto = {
  src: string;
  alt: string;
  caption: string;
};

type GalleryPhotoItem = {
  kind: "photo";
  photo: ProcessPhoto;
  photoIndex: number;
};

type GalleryVideoItem = {
  kind: "video";
  film: ArtistFilm;
};

type GalleryItem = GalleryPhotoItem | GalleryVideoItem;

function interleaveGallery(photos: ProcessPhoto[], films: ArtistFilm[]): GalleryItem[] {
  if (films.length === 0) {
    return photos.map((photo, photoIndex) => ({ kind: "photo", photo, photoIndex }));
  }

  const items: GalleryItem[] = [];
  const spacing = Math.max(2, Math.floor(photos.length / (films.length + 1)));
  let filmIdx = 0;

  photos.forEach((photo, photoIndex) => {
    items.push({ kind: "photo", photo, photoIndex });
    if (filmIdx < films.length && (photoIndex + 1) % spacing === 0) {
      items.push({ kind: "video", film: films[filmIdx++] });
    }
  });

  while (filmIdx < films.length) {
    items.push({ kind: "video", film: films[filmIdx++] });
  }

  return items;
}

function PlayIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <polygon points="6 3 20 12 6 21 6 3" />
    </svg>
  );
}

export function ProcessGallery({
  photos,
  films = [],
}: {
  photos: ProcessPhoto[];
  films?: ArtistFilm[];
}) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);

  const items = useMemo(() => interleaveGallery(photos, films), [photos, films]);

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

  const beforeCount = Math.min(6, items.length);
  const beforeItems = items.slice(0, beforeCount);
  const featuredItems = items.slice(beforeCount, beforeCount + 3);
  const afterItems = items.slice(beforeCount + 3);

  // Mark trailing items so 3-column desktop rows (using a 6-track grid) never leave an orphan slot.
  const trailingWideCount =
    afterItems.length >= 4 && afterItems.length % 3 === 1
      ? 4
      : afterItems.length >= 2 && afterItems.length % 3 === 2
        ? 2
        : 0;
  const wideStartIndex = afterItems.length - trailingWideCount;

  const renderPhotoFigure = (photo: ProcessPhoto, photoIndex: number, wide = false) => (
    <figure key={`photo-${photo.src}-${photoIndex}`} className={`process-figure${wide ? " process-figure--wide" : ""}`}>
      <button
        type="button"
        className="process-figure__trigger"
        onClick={() => setActiveIndex(photoIndex)}
        aria-label={`Inspect photograph: ${photo.caption}`}
      >
        <ProgressiveImage
          src={photo.src}
          alt={photo.alt}
          loading={photoIndex < 3 ? "eager" : "lazy"}
          sizes={wide ? "(min-width: 1024px) 50vw, 100vw" : "(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"}
        />
        <span className="process-figure__expand" aria-hidden>
          <Icon name="expand" />
        </span>
      </button>
      <figcaption className="process-figure__caption">{photo.caption}</figcaption>
    </figure>
  );

  const renderVideoFigure = (film: ArtistFilm, wide = false) => {
    const playing = playingId === film.id;
    return (
      <figure key={`video-${film.id}`} className={`process-figure${wide ? " process-figure--wide" : ""}`}>
        {playing ? (
          <div className="process-figure__trigger process-figure__media">
            <video
              className="process-figure__video"
              poster={film.poster}
              controls
              autoPlay
              playsInline
              preload="metadata"
              onEnded={() => setPlayingId((current) => (current === film.id ? null : current))}
            >
              {film.srcWebm ? <source src={film.srcWebm} type="video/webm" /> : null}
              <source src={film.src} type="video/mp4" />
            </video>
          </div>
        ) : (
          <button
            type="button"
            className="process-figure__trigger"
            onClick={() => setPlayingId(film.id)}
            aria-label={`Play film: ${film.title}`}
          >
            <ProgressiveImage
              src={film.poster}
              alt={film.posterAlt}
              loading="lazy"
              style={film.posterPosition ? { objectPosition: film.posterPosition } : undefined}
              sizes={wide ? "(min-width: 1024px) 50vw, 100vw" : "(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"}
            />
            <span className="process-figure__play" aria-hidden>
              <PlayIcon />
            </span>
            {film.duration ? <span className="process-figure__duration">{film.duration}</span> : null}
          </button>
        )}
        <figcaption className="process-figure__caption">
          {film.title}. {(film.description.split(/(?<=\.)\s/)[0] || film.description).trim()}
        </figcaption>
      </figure>
    );
  };

  const renderItem = (item: GalleryItem, wide = false) =>
    item.kind === "photo"
      ? renderPhotoFigure(item.photo, item.photoIndex, wide)
      : renderVideoFigure(item.film, wide);

  const activePhoto = activeIndex !== null ? photos[activeIndex] : null;

  return (
    <>
      <section className="process-gallery" aria-label="Studio process photographs and films">
        {beforeItems.length > 0 && (
          <div className="process-grid">{beforeItems.map((item) => renderItem(item))}</div>
        )}

        <div className="process-after">
          <div className="process-editorial-row">
            {featuredItems[0] && renderItem(featuredItems[0])}
            {featuredItems[1] && renderItem(featuredItems[1])}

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

            {featuredItems[2] && renderItem(featuredItems[2])}
          </div>

          {afterItems.length > 0 && (
            <div className="process-grid process-grid--after">
              {afterItems.map((item, idx) =>
                renderItem(item, trailingWideCount > 0 && idx >= wideStartIndex),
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
