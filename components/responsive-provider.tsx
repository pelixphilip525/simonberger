"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { RESPONSIVE_DELAY_MS, applyResponsiveTokens } from "@/lib/responsive";

type ResponsiveValue = {
  /** Debounced viewport width (updates 300ms after resize settles). */
  width: number;
  ready: boolean;
};

const ResponsiveContext = createContext<ResponsiveValue | null>(null);

export function ResponsiveProvider({ children }: { children: React.ReactNode }) {
  const [width, setWidth] = useState(0);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let timer = 0;

    const apply = (next: number, immediate = false) => {
      const run = () => {
        setWidth(next);
        applyResponsiveTokens(next);
        setReady(true);
      };
      if (immediate) {
        run();
        return;
      }
      window.clearTimeout(timer);
      timer = window.setTimeout(run, RESPONSIVE_DELAY_MS);
    };

    apply(window.innerWidth, true);

    const onResize = () => apply(window.innerWidth, false);
    window.addEventListener("resize", onResize);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  const value = useMemo(() => ({ width: width || 1024, ready }), [width, ready]);

  return <ResponsiveContext.Provider value={value}>{children}</ResponsiveContext.Provider>;
}

export function useResponsive() {
  const ctx = useContext(ResponsiveContext);
  if (!ctx) throw new Error("useResponsive must be used inside ResponsiveProvider");
  return ctx;
}
