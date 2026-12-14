"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { ArtistFilm } from "@/lib/artist-films";

function PlayIcon({ size = 22, filled = false, className = "" }: { size?: number; filled?: boolean; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      <polygon points="6 3 20 12 6 21 6 3" />
    </svg>
  );
}

function ArrowRightIcon({ size = 16 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M5 12h14" />
      <path d="m12 5 7 7-7 7" />
    </svg>
  );
}

function ArtistVideoCard({
  film,
  playing,
  onPlay,
  onStop,
}: {
  film: ArtistFilm;
  playing: boolean;
  onPlay: () => void;
  onStop: () => void;
}) {
  const previewRef = useRef<HTMLVideoElement>(null);

  // Show a real frame from the MP4 (not a stale poster image).
  useEffect(() => {
    if (playing) return;
    const video = previewRef.current;
    if (!video) return;

    const seekPreview = () => {
      try {
        const target = Number.isFinite(video.duration) && video.duration > 1.5 ? 1.2 : 0.1;
        if (Math.abs(video.currentTime - target) > 0.05) {
          video.currentTime = target;
        }
      } catch {
        /* ignore seek errors before metadata is ready */
      }
    };

    video.addEventListener("loadedmetadata", seekPreview);
    if (video.readyState >= 1) seekPreview();
    return () => video.removeEventListener("loadedmetadata", seekPreview);
  }, [film.src, playing]);

  return (
    <article className="artist-film-card">
      {playing ? (
        <div className="artist-film-card__media">
          <video
            className="artist-film-card__video"
            src={film.src}
            controls
            autoPlay
            playsInline
            preload="metadata"
            onEnded={onStop}
          />
        </div>
      ) : (
        <button
          type="button"
          className="artist-film-card__poster"
          aria-label={`Play film: ${film.title}`}
          onClick={onPlay}
        >
          <video
            ref={previewRef}
            className="artist-film-card__preview"
            src={`${film.src}#t=1.2`}
            muted
            playsInline
            preload="metadata"
            aria-hidden
          />
          <span className="artist-film-card__overlay" aria-hidden />
          <span className="artist-film-card__play" aria-hidden>
            <PlayIcon size={22} filled className="artist-film-card__play-icon" />
          </span>
          {film.duration && <span className="artist-film-card__duration">{film.duration}</span>}
        </button>
      )}

      <div className="artist-film-card__body">
        <p className="artist-film-card__category">{film.category}</p>
        <h3 className="artist-film-card__title">{film.title}</h3>
        <p className="artist-film-card__desc">{film.description}</p>
      </div>
    </article>
  );
}

export function ArtistFilmsSection({ films }: { films: ArtistFilm[] }) {
  const [playingId, setPlayingId] = useState<string | null>(null);

  if (films.length === 0) return null;

  return (
    <section className="artist-films" aria-labelledby="artist-films-heading">
      <header className="artist-films__header">
        <p className="artist-films__label">
          <span>FILMS · LIVE EXPERIENCES</span>
          <span className="artist-films__rule" aria-hidden />
        </p>
        <h2 id="artist-films-heading" className="artist-films__title">
          Art in Motion
        </h2>
        <p className="artist-films__subtitle">
          Witness the extraordinary transformation of glass.
        </p>
        <p className="artist-films__intro">
          Experience Simon Berger&apos;s artistic practice beyond the finished artwork. Through live performances,
          exhibitions and encounters with audiences, discover how glass becomes a medium of creation and shared
          experience.
        </p>
      </header>

      <div className="artist-films__grid-wrap">
        <div className="artist-films__grid">
          {films.map((film) => (
            <ArtistVideoCard
              key={film.id}
              film={film}
              playing={playingId === film.id}
              onPlay={() => setPlayingId(film.id)}
              onStop={() => setPlayingId((current) => (current === film.id ? null : current))}
            />
          ))}
        </div>
      </div>

      <div className="artist-films__more">
        <Link href="/process" className="artist-films__more-link">
          <span>Discover the Artistic Process</span>
          <ArrowRightIcon size={17} />
        </Link>
      </div>
    </section>
  );
}
