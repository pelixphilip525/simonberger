"use client";

import Link from "next/link";
import { useState } from "react";
import { ProgressiveImage } from "@/components/progressive-image";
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
  return (
    <article className="artist-film-card">
      {playing ? (
        <div className="artist-film-card__media">
          <video
            className="artist-film-card__video"
            poster={film.poster}
            controls
            autoPlay
            playsInline
            preload="metadata"
            onEnded={onStop}
          >
            {film.srcWebm ? <source src={film.srcWebm} type="video/webm" /> : null}
            <source src={film.src} type="video/mp4" />
          </video>
        </div>
      ) : (
        <button
          type="button"
          className="artist-film-card__poster"
          aria-label={`Play film: ${film.title}`}
          onClick={onPlay}
        >
          <ProgressiveImage
            src={film.poster}
            alt={film.posterAlt}
            loading="lazy"
            style={film.posterPosition ? { objectPosition: film.posterPosition } : undefined}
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

export function ArtistFilmsSection({
  films,
  showProcessLink = true,
}: {
  films: ArtistFilm[];
  /** Hide when already on /process to avoid a self-link. */
  showProcessLink?: boolean;
}) {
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

      {showProcessLink ? (
        <div className="artist-films__more">
          <Link href="/process" className="artist-films__more-link">
            <span>Discover the Artistic Process</span>
            <ArrowRightIcon size={17} />
          </Link>
        </div>
      ) : null}
    </section>
  );
}
