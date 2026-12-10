"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

const STORAGE_KEY = "sb_visit_recorded_at";
const THROTTLE_MS = 5 * 60 * 1000;

export function UserVisitTracker({ enabled }: { enabled: boolean }) {
  const pathname = usePathname();

  useEffect(() => {
    if (!enabled) return;
    try {
      const last = Number(sessionStorage.getItem(STORAGE_KEY) || "0");
      if (Date.now() - last < THROTTLE_MS) return;
      sessionStorage.setItem(STORAGE_KEY, String(Date.now()));
    } catch {
      // sessionStorage may be unavailable in private mode
    }

    fetch("/api/account/visit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path: pathname }),
      keepalive: true,
    }).catch(() => undefined);
  }, [enabled, pathname]);

  return null;
}
