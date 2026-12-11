"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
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

function ArrowLeftIcon({ size = 18 }: { size?: number }) {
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
      <path d="m12 19-7-7 7-7" />
      <path d="M19 12H5" />
    </svg>
  );
}

function CloseIcon({ size = 20 }: { size?: number }) {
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
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </svg>
  );
}

function ArtistVideoCard({
  film,
  onOpen,
}: {
  film: ArtistFilm;
  onOpen: (trigger: HTMLElement | null) => void;
}) {
  return (
    <article className="artist-film-card">
      <button
        type="button"
        className="artist-film-card__poster"
        aria-label={`Play film: ${film.title}`}
        onClick={(e) => onOpen(e.currentTarget)}
      >
        <img
          src={film.poster}
          alt={film.posterAlt}
          loading="lazy"
          decoding="async"
          style={film.posterPosition ? { objectPosition: film.posterPosition } : undefined}
        />
        <span className="artist-film-card__overlay" aria-hidden />
        <span className="artist-film-card__play" aria-hidden>
          <PlayIcon size={22} filled className="artist-film-card__play-icon" />
        </span>
        {film.duration && <span className="artist-film-card__duration">{film.duration}</span>}
      </button>

      <div className="artist-film-card__body">
        <p className="artist-film-card__category">{film.category}</p>
        <h3 className="artist-film-card__title">{film.title}</h3>
        <p className="artist-film-card__desc">{film.description}</p>
        <div className="artist-film-card__footer">
          <button
            type="button"
            className="artist-film-card__action"
            aria-label={`Watch film: ${film.title}`}
            onClick={(e) => onOpen(e.currentTarget)}
          >
            <PlayIcon size={16} />
            <span>Watch Film</span>
            <ArrowRightIcon size={16} />
          </button>
        </div>
      </div>
    </article>
  );
}

function CinematicVideoModal({
  films,
  activeIndex,
  onClose,
  onSelectIndex,
}: {
  films: ArtistFilm[];
  activeIndex: number;
  onClose: () => void;
  onSelectIndex: (index: number) => void;
}) {
  const film = films[activeIndex];
  const videoRef = useRef<HTMLVideoElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [failed, setFailed] = useState(false);
  const [retryKey, setRetryKey] = useState(0);

  const stopAndRelease = useCallback(() => {
    const el = videoRef.current;
    if (!el) return;
    el.pause();
    el.removeAttribute("src");
    el.load();
  }, []);

  const handleClose = useCallback(() => {
    stopAndRelease();
    onClose();
  }, [stopAndRelease, onClose]);

  const handleSwitch = useCallback(
    (next: number) => {
      if (next < 0 || next >= films.length) return;
      stopAndRelease();
      setFailed(false);
      onSelectIndex(next);
    },
    [films.length, stopAndRelease, onSelectIndex],
  );

  useEffect(() => {
    setFailed(false);
  }, [activeIndex]);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        handleClose();
      } else if (event.key === "ArrowLeft" && activeIndex > 0) {
        handleSwitch(activeIndex - 1);
      } else if (event.key === "ArrowRight" && activeIndex < films.length - 1) {
        handleSwitch(activeIndex + 1);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
      stopAndRelease();
    };
  }, [activeIndex, films.length, handleClose, handleSwitch, stopAndRelease]);

  if (!film) return null;

  const currentLabel = `${String(activeIndex + 1).padStart(2, "0")} / ${String(films.length).padStart(2, "0")}`;

  return createPortal(
    <div
      className="film-modal__backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="film-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className="film-modal__container">
        <header className="film-modal__header">
          <div className="film-modal__heading">
            <p className="film-modal__category">{film.category}</p>
            <h2 id="film-modal-title" className="film-modal__title">
              {film.title}
            </h2>
          </div>
          <button
            ref={closeRef}
            type="button"
            className="film-modal__close"
            aria-label="Close video player"
            onClick={handleClose}
          >
            <CloseIcon size={20} />
          </button>
        </header>

        <div className="film-modal__stage">
          {failed ? (
            <div className="film-modal__error" role="alert">
              <p>This film could not be loaded right now.</p>
              <button
                type="button"
                className="film-modal__retry"
                onClick={() => {
                  setFailed(false);
                  setRetryKey((k) => k + 1);
                }}
              >
                Try again
              </button>
            </div>
          ) : (
            <video
              key={`${film.id}-${retryKey}`}
              ref={videoRef}
              className="film-modal__video"
              src={film.src}
              poster={film.poster}
              controls
              autoPlay
              playsInline
              preload="metadata"
              onError={() => setFailed(true)}
            />
          )}
        </div>

        {films.length > 1 && (
          <nav className="film-modal__nav" aria-label="Film navigation">
            <button
              type="button"
              className="film-modal__nav-btn"
              disabled={activeIndex === 0}
              onClick={() => handleSwitch(activeIndex - 1)}
            >
              <ArrowLeftIcon size={18} />
              <span>Previous Film</span>
            </button>

            <span className="film-modal__counter" aria-live="polite">
              {currentLabel}
            </span>

            <button
              type="button"
              className="film-modal__nav-btn"
              disabled={activeIndex === films.length - 1}
              onClick={() => handleSwitch(activeIndex + 1)}
            >
              <span>Next Film</span>
              <ArrowRightIcon size={18} />
            </button>
          </nav>
        )}
      </div>
    </div>,
    document.body,
  );
}

export function ArtistFilmsSection({ films }: { films: ArtistFilm[] }) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [mounted, setMounted] = useState(false);
  const triggerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (films.length === 0) return null;

  function openFilm(index: number, trigger: HTMLElement | null) {
    triggerRef.current = trigger;
    setActiveIndex(index);
  }

  function closeFilm() {
    setActiveIndex(null);
    const el = triggerRef.current;
    triggerRef.current = null;
    if (el) window.requestAnimationFrame(() => el.focus());
  }

  return (
    <section className="artist-films" aria-labelledby="artist-films-heading">
      <header className="artist-films__header">
        <p className="artist-films__label">
          <span>FILMS · STUDIO</span>
          <span className="artist-films__rule" aria-hidden />
        </p>
        <h2 id="artist-films-heading" className="artist-films__title">
          Inside the World of Simon Berger
        </h2>
        <p className="artist-films__subtitle">
          Discover the artist, his creative process and the extraordinary possibilities of glass.
        </p>
      </header>

      <div className="artist-films__grid-wrap">
        <div className="artist-films__grid">
          {films.map((film, index) => (
            <ArtistVideoCard key={film.id} film={film} onOpen={(trigger) => openFilm(index, trigger)} />
          ))}
        </div>
      </div>

      <div className="artist-films__more">
        <Link href="/process" className="artist-films__more-link">
          <span>Discover the Artistic Process</span>
          <ArrowRightIcon size={17} />
        </Link>
      </div>

      {mounted && activeIndex !== null && (
        <CinematicVideoModal
          films={films}
          activeIndex={activeIndex}
          onClose={closeFilm}
          onSelectIndex={setActiveIndex}
        />
      )}
    </section>
  );
}
