"use client";

import { useEffect, useLayoutEffect, useState } from "react";

export const ADMIN_THEME_KEY = "sb-admin-theme";
const THEME_EVENT = "sb-admin-theme";

export const ADMIN_THEME_BOOT = `try{if(localStorage.getItem("${ADMIN_THEME_KEY}")==="dark"){document.documentElement.setAttribute("data-admin-theme","dark")}}catch(e){}`;

type AdminThemeName = "light" | "dark";

function readTheme(): AdminThemeName {
  try {
    return localStorage.getItem(ADMIN_THEME_KEY) === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

function applyTheme(theme: AdminThemeName) {
  if (theme === "dark") document.documentElement.setAttribute("data-admin-theme", "dark");
  else document.documentElement.removeAttribute("data-admin-theme");
}

function writeTheme(theme: AdminThemeName) {
  try {
    localStorage.setItem(ADMIN_THEME_KEY, theme);
  } catch {
    /* Preference stays in memory for this visit if storage is blocked. */
  }
  applyTheme(theme);
  window.dispatchEvent(new Event(THEME_EVENT));
}

export function AdminTheme({ children }: { children: React.ReactNode }) {
  useLayoutEffect(() => {
    applyTheme(readTheme());

    const sync = () => applyTheme(readTheme());
    const onStorage = (event: StorageEvent) => {
      if (event.key === ADMIN_THEME_KEY || event.key === null) sync();
    };

    window.addEventListener("storage", onStorage);
    window.addEventListener(THEME_EVENT, sync);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(THEME_EVENT, sync);
      document.documentElement.removeAttribute("data-admin-theme");
    };
  }, []);

  return children;
}

export function AdminThemeToggle({
  className,
  tone = "sidebar",
}: {
  className?: string;
  tone?: "sidebar" | "plain";
}) {
  const [theme, setTheme] = useState<AdminThemeName>("light");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const sync = () => setTheme(readTheme());
    sync();
    setReady(true);
    window.addEventListener(THEME_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(THEME_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const dark = theme === "dark";
  const label = dark ? "Light theme" : "Dark theme";

  return (
    <button
      type="button"
      className={
        className ??
        (tone === "sidebar"
          ? "inline-flex w-full items-center gap-2 rounded-sm px-0 py-1 text-left text-sm text-mist/80 transition hover:text-white"
          : "inline-flex items-center gap-2 text-sm text-stone transition hover:text-ink")
      }
      aria-pressed={dark}
      aria-label={ready ? `Switch to ${label.toLowerCase()}` : "Switch colour theme"}
      onClick={() => writeTheme(dark ? "light" : "dark")}
    >
      <span aria-hidden className="inline-flex h-4 w-4 items-center justify-center">
        {dark ? (
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6">
            <circle cx="12" cy="12" r="4" />
            <path d="M12 3v1.6M12 19.4V21M4.9 4.9l1.1 1.1M18 18l1.1 1.1M3 12h1.6M19.4 12H21M4.9 19.1 6 18M18 6l1.1-1.1" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6">
            <path d="M16.5 13.2A6.4 6.4 0 0 1 10.8 4.8 7 7 0 1 0 19.2 13a6.3 6.3 0 0 1-2.7.2Z" />
          </svg>
        )}
      </span>
      <span>{ready ? label : "Theme"}</span>
    </button>
  );
}
