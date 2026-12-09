"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";

type Gate = {
  /** Call as soon as the homepage hero video can play. */
  markHeroReady: () => void;
};

const LoadingGateContext = createContext<Gate | null>(null);

export function LoadingGateProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const home = pathname === "/";
  const [visible, setVisible] = useState(true);
  const [heroReady, setHeroReady] = useState(!home);
  const prevPathname = useRef<string | null>(null);

  // Only reset when the route actually changes — not on the initial mount.
  // (Child hero effects can mark ready before this effect; resetting then leaves the spinner stuck.)
  useEffect(() => {
    if (prevPathname.current === null) {
      prevPathname.current = pathname;
      return;
    }
    if (prevPathname.current === pathname) return;
    prevPathname.current = pathname;
    setVisible(true);
    setHeroReady(pathname !== "/");
  }, [pathname]);

  // Hide the moment the gate condition is met — no artificial delay
  useEffect(() => {
    if (!visible) return;
    if (home && !heroReady) return;
    setVisible(false);
  }, [visible, home, heroReady]);

  // Safety: never block forever if video fails
  useEffect(() => {
    if (!home || heroReady) return;
    const id = window.setTimeout(() => setHeroReady(true), 12000);
    return () => window.clearTimeout(id);
  }, [home, heroReady, pathname]);

  const markHeroReady = useCallback(() => setHeroReady(true), []);
  const value = useMemo(() => ({ markHeroReady }), [markHeroReady]);

  return (
    <LoadingGateContext.Provider value={value}>
      {visible && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-ivory" aria-busy aria-live="polite">
          <span className="sr-only">Loading</span>
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-line border-t-teal" />
        </div>
      )}
      {children}
    </LoadingGateContext.Provider>
  );
}

export function useLoadingGate() {
  const ctx = useContext(LoadingGateContext);
  if (!ctx) throw new Error("useLoadingGate must be used inside LoadingGateProvider");
  return ctx;
}
