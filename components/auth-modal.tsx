"use client";

import { useEffect, useRef } from "react";
import { Icon } from "@/components/icons";
import { AuthForms } from "@/components/auth-forms";
import { mediaSizes, mediaSrcSet, mediaUrl } from "@/lib/media-url";

export type AuthMode = "login" | "register" | "forgot";

export function AuthModal({
  mode,
  onClose,
}: {
  mode: AuthMode | null;
  onClose: () => void;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const open = mode !== null;

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    panelRef.current?.querySelector<HTMLElement>("input, button, [href]")?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      previous?.focus();
    };
  }, [open, onClose]);

  if (!mode) return null;

  return (
    <div className="auth-modal-root">
      <button
        type="button"
        className="auth-modal-backdrop"
        aria-label="Close authentication dialog"
        onClick={onClose}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-heading"
        className={`auth-modal-panel${mode === "register" ? " auth-modal-panel--wide" : ""}`}
        onKeyDown={(event) => {
          if (event.key !== "Tab" || !panelRef.current) return;
          const nodes = [
            ...panelRef.current.querySelectorAll<HTMLElement>(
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
        <button
          type="button"
          className="auth-modal-close"
          aria-label="Close authentication dialog"
          onClick={onClose}
        >
          <Icon name="close" className="h-[18px] w-[18px]" />
        </button>

        <div className="auth-modal-brand">
          <img
            src={mediaUrl("archive/logo/logo.png")}
            srcSet={mediaSrcSet(mediaUrl("archive/logo/logo.png"))}
            sizes={mediaSizes("logo")}
            alt="Simon Berger Glass Art"
            className="auth-modal-logo"
            width={240}
            height={120}
            decoding="async"
          />
        </div>

        <AuthForms mode={mode} headingId="auth-modal-heading" />
      </div>
    </div>
  );
}
