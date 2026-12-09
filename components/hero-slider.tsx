"use client";

import { useEffect, useRef, useState } from "react";
import { useLoadingGate } from "@/components/loading-gate";

export function HeroSlider({
  image,
  video,
  children,
}: {
  image: { src: string; alt: string };
  /** Optional looping background video. Prefer a public path like `/videos/hero.mp4`. */
  video?: string;
  children: React.ReactNode;
}) {
  const { markHeroReady } = useLoadingGate();
  const [ready, setReady] = useState(!video);
  const [usePosterOnly, setUsePosterOnly] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const signaled = useRef(false);

  function signalReady() {
    markHeroReady();
    if (signaled.current) return;
    signaled.current = true;
    setReady(true);
  }

  useEffect(() => {
    if (!video || usePosterOnly) {
      signalReady();
      return;
    }

    const el = videoRef.current;
    if (!el) {
      signalReady();
      return;
    }

    let cancelled = false;

    const onReady = () => {
      if (cancelled) return;
      signalReady();
    };

    const onError = () => {
      if (cancelled) return;
      // Real media error only — keep poster, drop the broken <video>
      setUsePosterOnly(true);
      signalReady();
    };

    el.muted = true;
    el.defaultMuted = true;
    el.playsInline = true;
    el.setAttribute("playsinline", "");
    el.setAttribute("webkit-playsinline", "");
    el.setAttribute("muted", "");

    el.addEventListener("loadeddata", onReady);
    el.addEventListener("canplay", onReady);
    el.addEventListener("playing", onReady);
    el.addEventListener("error", onError);

    if (el.readyState >= 2) onReady();

    const tryPlay = () => {
      el.muted = true;
      const play = el.play();
      if (play) play.catch(() => undefined);
    };

    tryPlay();

    // Retry play when the tab becomes visible (common on mobile after scroll/lock)
    const onVisibility = () => {
      if (document.visibilityState === "visible") tryPlay();
    };
    document.addEventListener("visibilitychange", onVisibility);

    // Safety fallback only if the network stalls completely
    const readyFallback = window.setTimeout(() => {
      if (!cancelled) signalReady();
    }, 12000);

    // Keep nudging play while the element is still in a loading state
    const playNudge = window.setInterval(() => {
      if (cancelled || usePosterOnly) return;
      if (el.paused) tryPlay();
      if (el.readyState >= 2) {
        onReady();
        window.clearInterval(playNudge);
      }
    }, 800);

    return () => {
      cancelled = true;
      window.clearTimeout(readyFallback);
      window.clearInterval(playNudge);
      document.removeEventListener("visibilitychange", onVisibility);
      el.removeEventListener("loadeddata", onReady);
      el.removeEventListener("canplay", onReady);
      el.removeEventListener("playing", onReady);
      el.removeEventListener("error", onError);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [video, usePosterOnly, markHeroReady]);

  const showVideo = Boolean(video) && !usePosterOnly;

  return (
    <section
      id="studio-hero"
      className="relative z-[1] -mt-[var(--header-h)] mb-[var(--header-h)] h-[100svh] min-h-[560px] overflow-hidden bg-[#1a1a18] md:min-h-[640px]"
    >
      {!showVideo && (
        <img
          src={image.src}
          alt={image.alt}
          className="absolute inset-0 h-full w-full scale-[1.02] object-cover object-[42%_center] transition-[object-position] duration-300 min-[769px]:object-[72%_center] lg:object-center"
          decoding="async"
        />
      )}

      {showVideo && (
        <video
          ref={videoRef}
          className="absolute inset-0 h-full w-full scale-[1.02] object-cover object-[42%_center] transition-[object-position] duration-300 min-[769px]:object-[72%_center] lg:object-center"
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          aria-hidden
        >
          <source src={video} type="video/mp4" />
        </video>
      )}

      <div
        className={`pointer-events-none absolute inset-0 z-10 flex items-end px-[var(--page-pad-x)] pb-10 transition-[opacity,padding,align-items] duration-300 lg:items-center lg:pb-0 ${ready ? "opacity-100" : "opacity-0"}`}
        style={{ paddingTop: "var(--header-h)" }}
      >
        <div className="pointer-events-auto w-full min-[1200px]:mx-auto min-[1200px]:max-w-[1440px]">
          <div className="w-full max-w-[36rem] min-[1440px]:max-w-[38rem]">{children}</div>
        </div>
      </div>
    </section>
  );
}
