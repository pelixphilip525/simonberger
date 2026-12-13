"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/icons";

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

export function Dialog({
  open,
  title,
  subtitle,
  titleClassName,
  onClose,
  children,
  wide = false,
  layer = "base",
  className = "",
}: {
  open: boolean;
  title: string;
  subtitle?: string;
  titleClassName?: string;
  onClose: () => void;
  children: React.ReactNode;
  wide?: boolean;
  /** Nested overlays (e.g. wallet picker on top of checkout) sit above base dialogs. */
  layer?: "base" | "nested";
  className?: string;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        onClose();
      }
    };
    document.addEventListener("keydown", onKey);
    lockPageScroll();
    panel.current?.querySelector<HTMLElement>("button, [href], input, select, textarea")?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      unlockPageScroll();
      previous?.focus();
    };
  }, [open, onClose]);

  if (!open || !mounted) return null;

  return createPortal(
    <div
      className={`studio-dialog-root${layer === "nested" ? " studio-dialog-root--nested" : ""}`}
    >
      <button type="button" className="studio-dialog-backdrop" aria-label="Close" onClick={onClose} />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`studio-dialog-panel ${wide ? "studio-dialog-panel--wide" : ""} ${className}`.trim()}
        onKeyDown={(event) => {
          if (event.key !== "Tab" || !panel.current) return;
          const nodes = [
            ...panel.current.querySelectorAll<HTMLElement>(
              "button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled])",
            ),
          ];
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
        }}
      >
        <div className="studio-dialog-header">
          <div className="studio-dialog-heading">
            <h2 id={titleId} className={titleClassName || "studio-dialog-title"}>
              {title}
            </h2>
            {subtitle ? <p className="studio-dialog-subtitle">{subtitle}</p> : null}
          </div>
          <button
            type="button"
            className="studio-dialog-close"
            aria-label="Close"
            onClick={onClose}
          >
            <Icon name="close" className="h-5 w-5" />
          </button>
        </div>
        <div className="studio-dialog-body">{children}</div>
      </div>
    </div>,
    document.body,
  );
}
