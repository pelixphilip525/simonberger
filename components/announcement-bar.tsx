"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Icon } from "@/components/icons";
import type { PublicAnnouncement } from "@/lib/acquisition-benefits/service";

const DISMISS_KEY = "sb_announce_dismiss";

export function AnnouncementBar({ initial = null }: { initial?: PublicAnnouncement | null }) {
  const [message, setMessage] = useState<string | null>(initial?.message ?? null);
  const [href, setHref] = useState<string | null>(initial?.href || "/acquisition-benefits");
  const [promotionId, setPromotionId] = useState<string | null>(initial?.promotionId ?? null);
  const [visible, setVisible] = useState(Boolean(initial?.message));

  useEffect(() => {
    if (!initial?.message) {
      document.documentElement.style.setProperty("--announce-h", "0px");
      return;
    }
    try {
      const dismissed = sessionStorage.getItem(DISMISS_KEY);
      if (dismissed === initial.promotionId || dismissed === "1") {
        setVisible(false);
        document.documentElement.style.setProperty("--announce-h", "0px");
        return;
      }
    } catch {
      // sessionStorage may be unavailable
    }
    setMessage(initial.message);
    setHref(initial.href || "/acquisition-benefits");
    setPromotionId(initial.promotionId);
    setVisible(true);
    document.documentElement.style.setProperty("--announce-h", "40px");
  }, [initial]);

  if (!visible || !message) return null;

  return (
    <div className="announce-bar" role="region" aria-label="Promotional announcement">
      <Link href={href || "/acquisition-benefits"} prefetch={false} className="announce-bar__link">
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
            sessionStorage.setItem(DISMISS_KEY, promotionId || "1");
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
