"use client";

import { useEffect, useRef } from "react";
import { Icon } from "@/components/icons";

export function Dialog({
  open,
  title,
  subtitle,
  titleClassName,
  onClose,
  children,
  wide = false,
}: {
  open: boolean;
  title: string;
  subtitle?: string;
  titleClassName?: string;
  onClose: () => void;
  children: React.ReactNode;
  wide?: boolean;
}) {
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    panel.current?.querySelector<HTMLElement>("button, [href], input, select, textarea")?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      previous?.focus();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="studio-dialog-root">
      <button className="studio-dialog-backdrop" aria-label="Close" onClick={onClose} />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby="dialog-title"
        className={`studio-dialog-panel ${wide ? "studio-dialog-panel--wide" : ""}`}
        onKeyDown={(event) => {
          if (event.key !== "Tab" || !panel.current) return;
          const nodes = [...panel.current.querySelectorAll<HTMLElement>("button, [href], input, select, textarea")];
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
        <div className="mb-5 flex items-start justify-between gap-4">
          <div className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1">
            <h2 id="dialog-title" className={titleClassName || "font-serif text-3xl leading-none"}>
              {title}
            </h2>
            {subtitle ? <p className="artwork-preview-header__category">{subtitle}</p> : null}
          </div>
          <button
            type="button"
            className="grid h-10 w-10 shrink-0 place-items-center text-ink transition hover:text-[#103F38]"
            aria-label="Close"
            onClick={onClose}
          >
            <Icon name="close" className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
