"use client";

import { createContext, useCallback, useContext, useMemo } from "react";

type Gate = {
  /** Call as soon as the homepage hero video can play. */
  markHeroReady: () => void;
};

const LoadingGateContext = createContext<Gate | null>(null);

export function LoadingGateProvider({ children }: { children: React.ReactNode }) {
  const markHeroReady = useCallback(() => {}, []);
  const value = useMemo(() => ({ markHeroReady }), [markHeroReady]);

  return <LoadingGateContext.Provider value={value}>{children}</LoadingGateContext.Provider>;
}

export function useLoadingGate() {
  const ctx = useContext(LoadingGateContext);
  if (!ctx) throw new Error("useLoadingGate must be used inside LoadingGateProvider");
  return ctx;
}
