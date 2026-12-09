"use client";

import { useState } from "react";
import { Icon } from "@/components/icons";
import { useUi } from "@/components/providers";

export type GalleryImage = { src: string; alt: string; credit?: string | null };

export function Gallery({
  images,
  title,
  category,
  material,
  priceCents,
  purchasable,
  availability,
}: {
  images: GalleryImage[];
  title: string;
  category?: string;
  material?: string | null;
  priceCents?: number | null;
  purchasable?: boolean;
  availability?: string;
}) {
  const [index, setIndex] = useState(0);
  const ui = useUi();
  const current = images[index] || images[0];

  if (!current) {
    return (
      <div className="work-gallery__frame work-gallery__frame--empty">
        <span>Photograph to follow</span>
      </div>
    );
  }

  function openFullscreen() {
    ui.open({
      name: "preview",
      src: current.src,
      alt: current.alt,
      title,
      category,
      material,
      priceCents,
      purchasable,
      availability,
    });
  }

  return (
    <figure className="work-gallery">
      <div className="work-gallery__frame">
        <img
          src={current.src}
          alt={current.alt}
          className="work-gallery__img"
          onClick={openFullscreen}
        />
        <button
          type="button"
          className="work-gallery__expand"
          aria-label="View full-size artwork"
          onClick={openFullscreen}
        >
          <Icon name="expand" />
        </button>
      </div>

      <div className="work-gallery__footer">
        <button type="button" className="work-gallery__microcopy" onClick={openFullscreen}>
          <Icon name="expand" className="work-gallery__microcopy-icon" />
          <span>View artwork in full detail</span>
        </button>
        {current.credit && (
          <figcaption className="work-gallery__credit">Photograph: {current.credit}</figcaption>
        )}
      </div>

      {images.length > 1 && (
        <div className="work-gallery__thumbs" role="list" aria-label="Artwork views">
          {images.map((image, imageIndex) => (
            <button
              key={image.src}
              type="button"
              className={`work-gallery__thumb${imageIndex === index ? " is-active" : ""}`}
              onClick={() => setIndex(imageIndex)}
              aria-label={`View image ${imageIndex + 1} of ${images.length}`}
              aria-current={imageIndex === index ? "true" : undefined}
            >
              <img src={image.src} alt="" />
            </button>
          ))}
        </div>
      )}
    </figure>
  );
}
