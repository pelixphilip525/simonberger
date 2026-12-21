"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ProgressiveImage } from "@/components/progressive-image";
import { mediaSizes } from "@/lib/media-url";

export type GalleryImage = { src: string; alt: string; credit?: string | null };

const ZOOM_DELAY_MS = 1000;
const ZOOM_SCALE = 2.6;

type ZoomRect = {
  top: number;
  left: number;
  width: number;
  height: number;
};

export function Gallery({
  images,
}: {
  images: GalleryImage[];
  title?: string;
  category?: string;
  material?: string | null;
  priceCents?: number | null;
  purchasable?: boolean;
  availability?: string;
}) {
  const [index, setIndex] = useState(0);
  const [zoomActive, setZoomActive] = useState(false);
  const [zoomRect, setZoomRect] = useState<ZoomRect | null>(null);
  const [cursor, setCursor] = useState({
    xPct: 50,
    yPct: 50,
    lensLeft: 0,
    lensTop: 0,
    lensWidth: 160,
    lensHeight: 160,
  });
  const [mounted, setMounted] = useState(false);

  const frameRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const current = images[index] || images[0];

  useEffect(() => {
    setMounted(true);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  function measureInfoPanel(): ZoomRect | null {
    const infoEl = document.querySelector(".work-detail__info");
    const frameEl = frameRef.current;
    if (!infoEl || !frameEl) return null;

    const infoRect = infoEl.getBoundingClientRect();
    const frameRect = frameEl.getBoundingClientRect();

    // Only activate side-by-side overlay when the info column is positioned to the right of the image
    if (infoRect.left < frameRect.right - 20) return null;

    const top = Math.max(12, infoRect.top);
    const maxHeight = window.innerHeight - top - 16;
    const height = Math.max(320, Math.min(infoRect.height, maxHeight));

    return {
      top,
      left: infoRect.left,
      width: infoRect.width,
      height,
    };
  }

  function updatePosition(clientX: number, clientY: number) {
    const frameEl = frameRef.current;
    if (!frameEl) return;
    const rect = frameEl.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const lensWidth = rect.width / ZOOM_SCALE;
    const lensHeight = rect.height / ZOOM_SCALE;

    const relX = Math.max(0, Math.min(rect.width, clientX - rect.left));
    const relY = Math.max(0, Math.min(rect.height, clientY - rect.top));

    const halfW = lensWidth / 2;
    const halfH = lensHeight / 2;

    const clampedCenterX = Math.max(halfW, Math.min(rect.width - halfW, relX));
    const clampedCenterY = Math.max(halfH, Math.min(rect.height - halfH, relY));

    const xPct =
      rect.width > lensWidth
        ? ((clampedCenterX - halfW) / (rect.width - lensWidth)) * 100
        : 50;
    const yPct =
      rect.height > lensHeight
        ? ((clampedCenterY - halfH) / (rect.height - lensHeight)) * 100
        : 50;

    setCursor({
      xPct,
      yPct,
      lensLeft: clampedCenterX - halfW,
      lensTop: clampedCenterY - halfH,
      lensWidth,
      lensHeight,
    });
  }

  function handleMouseEnter(event: React.MouseEvent<HTMLDivElement>) {
    updatePosition(event.clientX, event.clientY);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      const measured = measureInfoPanel();
      if (measured) {
        setZoomRect(measured);
        setZoomActive(true);
      }
    }, ZOOM_DELAY_MS);
  }

  function handleMouseMove(event: React.MouseEvent<HTMLDivElement>) {
    updatePosition(event.clientX, event.clientY);
    if (zoomActive) {
      const measured = measureInfoPanel();
      if (measured) setZoomRect(measured);
    }
  }

  function handleMouseLeave() {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setZoomActive(false);
  }

  if (!current) {
    return (
      <div className="work-gallery__frame work-gallery__frame--empty">
        <span>Photograph to follow</span>
      </div>
    );
  }

  return (
    <figure className="work-gallery">
      <div className="work-gallery__stage">
        {images.length > 1 && (
          <div className="work-gallery__thumbs" role="list" aria-label="Artwork views">
            {images.map((image, imageIndex) => (
              <button
                key={`${image.src}-${imageIndex}`}
                type="button"
                className={`work-gallery__thumb${imageIndex === index ? " is-active" : ""}`}
                onMouseEnter={() => setIndex(imageIndex)}
                onFocus={() => setIndex(imageIndex)}
                onClick={() => setIndex(imageIndex)}
                aria-label={`View image ${imageIndex + 1} of ${images.length}`}
                aria-current={imageIndex === index ? "true" : undefined}
              >
                <ProgressiveImage src={image.src} alt="" loading="lazy" />
              </button>
            ))}
          </div>
        )}

        <div
          ref={frameRef}
          className={`work-gallery__frame${zoomActive ? " is-zooming" : ""}`}
          onMouseEnter={handleMouseEnter}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
        >
          <ProgressiveImage
            src={current.src}
            alt={current.alt}
            className="work-gallery__img"
            loading="eager"
            sizes={mediaSizes("gallery")}
            draggable={false}
          />

          {zoomActive && (
            <div
              className="work-gallery__lens"
              aria-hidden
              style={{
                left: `${cursor.lensLeft}px`,
                top: `${cursor.lensTop}px`,
                width: `${cursor.lensWidth}px`,
                height: `${cursor.lensHeight}px`,
              }}
            />
          )}
        </div>
      </div>

      {current.credit && (
        <div className="work-gallery__footer">
          <figcaption className="work-gallery__credit">Photograph: {current.credit}</figcaption>
        </div>
      )}

      {mounted &&
        zoomActive &&
        zoomRect &&
        createPortal(
          <div
            className="work-gallery__zoom-panel"
            aria-hidden
            style={{
              top: `${zoomRect.top}px`,
              left: `${zoomRect.left}px`,
              width: `${zoomRect.width}px`,
              height: `${zoomRect.height}px`,
              backgroundImage: `url("${current.src}")`,
              backgroundSize: `${ZOOM_SCALE * 100}%`,
              backgroundPosition: `${cursor.xPct}% ${cursor.yPct}%`,
            }}
          />,
          document.body,
        )}
    </figure>
  );
}
