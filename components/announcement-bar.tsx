"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Icon } from "@/components/icons";

const DISMISS_KEY = "sb_announce_dismiss";

export function AnnouncementBar() {
  const [message, setMessage] = useState<string | null>(null);
  const [href, setHref] = useState<string | null>("/acquisition-benefits");
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/promotions?mode=announcement", { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        const ann = data.announcement;
        if (!ann?.message || cancelled) return;
        const dismissed = sessionStorage.getItem(DISMISS_KEY);
        if (dismissed === ann.promotionId) return;
        setMessage(ann.message);
        setHref(ann.href || "/acquisition-benefits");
        setVisible(true);
        document.documentElement.style.setProperty("--announce-h", "40px");
      } catch {
        // ignore
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (!visible || !message) return null;

  return (
    <div className="announce-bar" role="region" aria-label="Promotional announcement">
      <Link href={href || "/acquisition-benefits"} className="announce-bar__link">
        <Icon name="gift" className="announce-bar__icon" />
        <span>{message}</span>
        <Icon name="arrowRight" className="announce-bar__arrow" />
      </Link>
      <button
        type="button"
        className="announce-bar__close"
        aria-label="Dismiss announcement"
        onClick={() => {
          setVisible(false);
          document.documentElement.style.setProperty("--announce-h", "0px");
          try {
            sessionStorage.setItem(DISMISS_KEY, "1");
          } catch {
            // ignore
          }
        }}
      >
        <Icon name="close" className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
