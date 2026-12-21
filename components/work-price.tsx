"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { useUi } from "@/components/providers";
import { formatUsd } from "@/lib/utils";
import type { Card } from "@/lib/catalog";

export function WorkPrice({
  slug,
  initialText,
  sold,
}: {
  slug: string;
  initialText: string;
  sold: boolean;
}) {
  const { user, sessionReady } = useUi();
  const [text, setText] = useState(initialText);

  useEffect(() => {
    setText(initialText);
  }, [initialText]);

  useEffect(() => {
    if (!sessionReady || !user) return;
    let cancelled = false;
    api<Card & { description?: string }>(`/api/products/${encodeURIComponent(slug)}`)
      .then((card) => {
        if (cancelled) return;
        const display =
          card.discountedPriceCents != null &&
          card.priceCents != null &&
          card.discountedPriceCents > 0 &&
          card.discountedPriceCents < card.priceCents
            ? card.discountedPriceCents
            : card.priceCents;
        if (display != null && display > 0) setText(formatUsd(display));
        else if (sold) setText("Sold");
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [sessionReady, user, slug, sold]);

  return <p className="work-detail__price">{text}</p>;
}
