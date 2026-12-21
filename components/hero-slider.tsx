"use client";

import { useEffect, useRef, useState } from "react";
import { useLoadingGate } from "@/components/loading-gate";
import { ProgressiveImage } from "@/components/progressive-image";

export function HeroSlider({
  image,
  video,
  children,
}: {
  image: { src: string; alt: string };
  /** Optional looping background video. Prefer WebM with an MP4 fallback. */
  video?: string | { webm?: string; mp4: string };
  children: React.ReactNode;
}) {
  const videoMp4 = typeof video === "string" ? video : video?.mp4;
  const videoWebm = typeof video === "string" ? undefined : video?.webm;
  const videoKey = videoWebm || videoMp4;
  const { markHeroReady } = useLoadingGate();
  const [videoReady, setVideoReady] = useState(false);
  const [usePosterOnly, setUsePosterOnly] = useState(false);
  const [allowVideo, setAllowVideo] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const signaled = useRef(false);

  function signalReady() {
    markHeroReady();
    if (signaled.current) return;
    signaled.current = true;
  }

  // Poster + copy paint immediately — never wait on the video file.
  useEffect(() => {
    signalReady();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!videoKey) return;
    let idleId = 0;
    let timeoutId = 0;
    const start = () => setAllowVideo(true);
    if (typeof window.requestIdleCallback === "function") {
      idleId = window.requestIdleCallback(start, { timeout: 1200 });
    } else {
      timeoutId = window.setTimeout(start, 350);
    }
    return () => {
      if (idleId && typeof window.cancelIdleCallback === "function") window.cancelIdleCallback(idleId);
      if (timeoutId) window.clearTimeout(timeoutId);
    };
  }, [videoKey]);

  useEffect(() => {
    if (!videoKey || usePosterOnly || !allowVideo) return;

    const el = videoRef.current;
    if (!el) return;

    let cancelled = false;

    const onReady = () => {
      if (cancelled) return;
      setVideoReady(true);
    };

    const onError = () => {
      if (cancelled) return;
      setUsePosterOnly(true);
      setVideoReady(false);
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
    else el.load();

    const tryPlay = () => {
      el.muted = true;
      const play = el.play();
      if (play) play.catch(() => undefined);
    };

    tryPlay();

    const onVisibility = () => {
      if (document.visibilityState === "visible") tryPlay();
    };
    document.addEventListener("visibilitychange", onVisibility);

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
      window.clearInterval(playNudge);
      document.removeEventListener("visibilitychange", onVisibility);
      el.removeEventListener("loadeddata", onReady);
      el.removeEventListener("canplay", onReady);
      el.removeEventListener("playing", onReady);
      el.removeEventListener("error", onError);
    };
  }, [videoKey, usePosterOnly, allowVideo]);

  const showVideo = Boolean(videoKey) && !usePosterOnly && allowVideo;

  return (
    <section
      id="studio-hero"
      className="relative z-[1] -mt-[var(--header-h)] mb-[var(--header-h)] h-[100svh] min-h-[560px] overflow-hidden bg-[#1a1a18] md:min-h-[640px]"
    >
      <ProgressiveImage
        src={image.src}
        alt={image.alt}
        loading="eager"
        fetchPriority="high"
        placeholderColor="#1a1a18"
        className="absolute inset-0 h-full w-full scale-[1.02] object-cover object-[42%_center] transition-[object-position] duration-300 min-[769px]:object-[72%_center] lg:object-center"
      />

      {showVideo && (
        <video
          ref={videoRef}
          className={`absolute inset-0 h-full w-full scale-[1.02] object-cover object-[42%_center] transition-[opacity,object-position] duration-500 min-[769px]:object-[72%_center] lg:object-center ${videoReady ? "opacity-100" : "opacity-0"}`}
          autoPlay
          muted
          loop
          playsInline
          preload="none"
          poster={image.src}
          aria-hidden
        >
          {videoWebm ? <source src={videoWebm} type="video/webm" /> : null}
          {videoMp4 ? <source src={videoMp4} type="video/mp4" /> : null}
        </video>
      )}

      <div
        className="pointer-events-none absolute inset-0 z-10 flex items-end px-[var(--page-pad-x)] pb-10 transition-[padding,align-items] duration-300 lg:items-center lg:pb-0"
        style={{ paddingTop: "var(--header-h)" }}
      >
        <div className="pointer-events-auto w-full min-[1200px]:mx-auto min-[1200px]:max-w-[1440px]">
          <div className="w-full max-w-[36rem] min-[1440px]:max-w-[38rem]">{children}</div>
        </div>
      </div>
    </section>
  );
}
