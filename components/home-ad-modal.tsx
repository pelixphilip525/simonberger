"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { Icon } from "@/components/icons";
import { HOME_ADS, HOME_AD_DELAY_MS, HOME_AD_DISMISS_KEY, type HomeAd } from "@/lib/home-ad-modal";
import { useUi } from "@/components/providers";

function todayKey() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

function wasDismissedToday() {
  try {
    return localStorage.getItem(HOME_AD_DISMISS_KEY) === todayKey();
  } catch {
    return false;
  }
}

function persistDismissToday() {
  try {
    localStorage.setItem(HOME_AD_DISMISS_KEY, todayKey());
  } catch {
    // Storage may be unavailable; closing still works for this visit.
  }
}

function scrollbarGap() {
  return Math.max(0, window.innerWidth - document.documentElement.clientWidth);
}

function lockPageScroll() {
  const gap = scrollbarGap();
  const html = document.documentElement;
  html.dataset.dialogLock = String(Number(html.dataset.dialogLock || "0") + 1);
  if (html.dataset.dialogLock !== "1") return;
  html.style.overflow = "hidden";
  document.body.style.overflow = "hidden";
  if (gap > 0) {
    html.style.setProperty("--dialog-scrollbar-gap", `${gap}px`);
    html.style.paddingRight = `${gap}px`;
    document.body.style.paddingRight = `${gap}px`;
  }
}

function unlockPageScroll() {
  const html = document.documentElement;
  const next = Math.max(0, Number(html.dataset.dialogLock || "1") - 1);
  if (next > 0) {
    html.dataset.dialogLock = String(next);
    return;
  }
  delete html.dataset.dialogLock;
  html.style.overflow = "";
  document.body.style.overflow = "";
  html.style.paddingRight = "";
  document.body.style.paddingRight = "";
  html.style.removeProperty("--dialog-scrollbar-gap");
}

let modalOwner: symbol | null = null;

function whenPageFullyLoaded(callback: () => void) {
  if (document.readyState === "complete") {
    callback();
    return () => undefined;
  }
  const onLoad = () => callback();
  window.addEventListener("load", onLoad, { once: true });
  return () => window.removeEventListener("load", onLoad);
}

export function HomeAdModal({ ads = HOME_ADS, signedIn }: { ads?: HomeAd[]; signedIn?: boolean }) {
  const ui = useUi();
  const signedInNow = signedIn ?? Boolean(ui.user);
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [hideToday, setHideToday] = useState(false);
  const [launcherVisible, setLauncherVisible] = useState(false);

  const ownerRef = useRef<symbol>(Symbol("home-ad-modal"));
  const active = ads[activeIndex] ?? ads[0];

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted || ads.length === 0) return;
    setLauncherVisible(true);
    if (wasDismissedToday()) return;
    if (modalOwner && modalOwner !== ownerRef.current) return;
    modalOwner = ownerRef.current;

    let delayTimer = 0;
    const cancelLoad = whenPageFullyLoaded(() => {
      delayTimer = window.setTimeout(() => {
        if (wasDismissedToday()) return;
        if (modalOwner !== ownerRef.current) return;
        setOpen(true);
        setLauncherVisible(false);
      }, HOME_AD_DELAY_MS);
    });

    return () => {
      cancelLoad();
      window.clearTimeout(delayTimer);
      if (modalOwner === ownerRef.current) modalOwner = null;
    };
  }, [ads.length, mounted]);

  const openModal = useCallback(() => {
    setClosing(false);
    setOpen(true);
    setLauncherVisible(false);
  }, []);

  const closeModal = useCallback(() => {
    if (hideToday) persistDismissToday();
    setClosing(true);
    window.setTimeout(() => {
      setOpen(false);
      setClosing(false);
      setLauncherVisible(true);
    }, 220);
  }, [hideToday]);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    lockPageScroll();
    const focusTimer = window.setTimeout(() => {
      panelRef.current?.querySelector<HTMLElement>(".home-ad-modal__close")?.focus();
    }, 40);

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeModal();
      }
    };
    document.addEventListener("keydown", onKey);

    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener("keydown", onKey);
      unlockPageScroll();
      previous?.focus?.();
    };
  }, [closeModal, open]);

  function selectAd(index: number) {
    if (index === activeIndex || index < 0 || index >= ads.length) return;
    setActiveIndex(index);
    contentRef.current?.scrollTo({ top: 0 });
  }

  function onMenuKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    const last = ads.length - 1;
    let next = activeIndex;
    if (event.key === "ArrowDown" || event.key === "ArrowRight") next = activeIndex === last ? 0 : activeIndex + 1;
    else if (event.key === "ArrowUp" || event.key === "ArrowLeft") next = activeIndex === 0 ? last : activeIndex - 1;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = last;
    else return;
    event.preventDefault();
    selectAd(next);
    tabRefs.current[next]?.focus();
  }

  function onPanelKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "Tab" || !panelRef.current) return;
    const nodes = [
      ...panelRef.current.querySelectorAll<HTMLElement>(
        "button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled])",
      ),
    ].filter((node) => !node.closest("[inert]"));
    if (!nodes.length) return;
    const first = nodes[0];
    const last = nodes[nodes.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  if (!mounted || !active) return null;

  const launcher =
    launcherVisible && !open
      ? createPortal(
        <button type="button" className="home-ad-reopen" onClick={openModal} aria-label="View advertisements again">
          <Icon name="gift" className="h-4 w-4" />
          <span>View offers</span>
        </button>,
        document.body,
      )
      : null;

  if (!open) return launcher;

  return (
    <>
      {createPortal(
        <div className={`home-ad-modal${closing ? " is-closing" : ""}`} data-home-ad-modal="instance">
          <button type="button" className="home-ad-modal__backdrop" aria-label="Close advertisement" onClick={closeModal} />
          <div
            ref={panelRef}
            className="home-ad-modal__panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            onKeyDown={onPanelKeyDown}
          >
            <button type="button" className="home-ad-modal__close" aria-label="Close" onClick={closeModal}>
              <Icon name="close" className="h-5 w-5" />
            </button>

            <div className="home-ad-modal__layout">
              <div className="home-ad-modal__sidebar">
                <div
                  className="home-ad-modal__menu"
                  role="tablist"
                  aria-label="Promotions"
                  aria-orientation="vertical"
                  onKeyDown={onMenuKeyDown}
                >
                  {ads.map((ad, index) => {
                    const selected = index === activeIndex;
                    return (
                      <button
                        key={ad.id}
                        ref={(node) => {
                          tabRefs.current[index] = node;
                        }}
                        type="button"
                        role="tab"
                        id={`home-ad-tab-${ad.id}`}
                        aria-selected={selected}
                        aria-controls="home-ad-panel"
                        tabIndex={selected ? 0 : -1}
                        className={`home-ad-modal__item${selected ? " is-active" : ""}`}
                        onClick={() => selectAd(index)}
                      >
                        <span className="home-ad-modal__item-icon" aria-hidden>
                          <Icon name={ad.icon} className="h-[18px] w-[18px]" />
                        </span>
                        <span className="home-ad-modal__item-title">{ad.menuTitle}</span>
                        <Icon name="chevronRight" className="home-ad-modal__item-arrow h-4 w-4" />
                      </button>
                    );
                  })}

                </div>

                <Link href="/acquisition-benefits" className="home-ad-modal__benefits" onClick={closeModal}>
                  All Preferential Conditions
                  <Icon name="arrowRight" className="h-4 w-4" />
                </Link>

                <label className="home-ad-modal__remember">
                  <input
                    type="checkbox"
                    checked={hideToday}
                    onChange={(event) => setHideToday(event.target.checked)}
                  />
                  <span>Don&apos;t show again today</span>
                </label>
              </div>

              <div
                id="home-ad-panel"
                ref={contentRef}
                className="home-ad-modal__content"
                role="tabpanel"
                aria-labelledby={`home-ad-tab-${active.id}`}
              >
                <div className="home-ad-modal__stages">
                  {ads.map((ad, index) => {
                    const selected = index === activeIndex;
                    const href = !signedInNow && ad.guestHref ? ad.guestHref : ad.href;
                    const buttonText = !signedInNow && ad.guestButtonText ? ad.guestButtonText : ad.buttonText;
                    return (
                      <div
                        key={ad.id}
                        className={`home-ad-modal__stage${selected ? " is-active" : ""}`}
                        aria-hidden={!selected}
                        inert={!selected}
                      >
                        <div className="home-ad-modal__banner">
                          {selected ? <img src={ad.bannerImage} alt={ad.bannerAlt} /> : null}
                        </div>
                        <div className="home-ad-modal__copy">
                          <h2 id={selected ? titleId : undefined} className="home-ad-modal__title">
                            {ad.title}
                          </h2>
                          <p className="home-ad-modal__desc">{ad.description}</p>
                          <Link href={href} className="home-ad-modal__cta" onClick={closeModal} tabIndex={selected ? undefined : -1}>
                            {buttonText}
                            <Icon name="arrowRight" className="h-4 w-4" />
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
