"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons";
import { ProgressiveImage } from "@/components/progressive-image";
import { cn } from "@/lib/utils";

export type CollectionCardImage = {
  src: string;
  alt: string;
};

export function CollectionCard({
  href,
  title,
  line,
  images,
}: {
  href: string;
  title: string;
  line?: string;
  images: CollectionCardImage[];
}) {
  const slides = images.slice(0, 3);
  const [index, setIndex] = useState(0);
  const [navVisible, setNavVisible] = useState(false);
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const count = slides.length;

  const clearHoverTimer = useCallback(() => {
    if (hoverTimer.current) {
      clearTimeout(hoverTimer.current);
      hoverTimer.current = null;
    }
  }, []);

  useEffect(() => () => clearHoverTimer(), [clearHoverTimer]);

  const onPointerEnter = useCallback(() => {
    clearHoverTimer();
    hoverTimer.current = setTimeout(() => setNavVisible(true), 500);
  }, [clearHoverTimer]);

  const onPointerLeave = useCallback(() => {
    clearHoverTimer();
    setNavVisible(false);
  }, [clearHoverTimer]);

  const go = useCallback(
    (direction: -1 | 1) => {
      if (count < 2) return;
      setIndex((value) => (value + direction + count) % count);
    },
    [count],
  );

  return (
    <article
      className={cn("collection-card group", navVisible && "is-nav-visible")}
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
    >
      <div className="collection-card__media" aria-roledescription="carousel" aria-label={`${title} images`}>
        {slides.length ? (
          slides.map((slide, slideIndex) => (
            <ProgressiveImage
              key={slide.src}
              src={slide.src}
              alt={slide.alt || title}
              className={cn("collection-card__image", slideIndex === index && "is-active")}
              loading={slideIndex === 0 ? "eager" : "lazy"}
              aria-hidden={slideIndex !== index}
            />
          ))
        ) : (
          <div className="collection-card__placeholder" aria-hidden />
        )}

        {count > 1 && (
          <>
            <button
              type="button"
              className="collection-card__nav collection-card__nav--prev"
              aria-label={`Previous ${title} image`}
              tabIndex={navVisible ? 0 : -1}
              onClick={(event) => {
                event.preventDefault();
                event.stopPropagation();
                go(-1);
              }}
            >
              <Icon name="chevronLeft" className="collection-card__nav-icon" />
            </button>
            <button
              type="button"
              className="collection-card__nav collection-card__nav--next"
              aria-label={`Next ${title} image`}
              tabIndex={navVisible ? 0 : -1}
              onClick={(event) => {
                event.preventDefault();
                event.stopPropagation();
                go(1);
              }}
            >
              <Icon name="chevronRight" className="collection-card__nav-icon" />
            </button>
          </>
        )}
      </div>

      <Link href={href} prefetch={false} className="collection-card__link">
        <span className="collection-card__caption">
          <span className="collection-card__title">{title}</span>
          {line ? <span className="collection-card__line">{line}</span> : null}
        </span>
      </Link>

      {count > 1 && (
        <div className="collection-card__dots" aria-hidden>
          {slides.map((slide, slideIndex) => (
            <span
              key={slide.src}
              className={cn("collection-card__dot", slideIndex === index && "is-active")}
            />
          ))}
        </div>
      )}
    </article>
  );
}
