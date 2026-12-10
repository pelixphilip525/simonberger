"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/client";
import type { Card } from "@/lib/catalog";
import { Icon } from "@/components/icons";
import { cn } from "@/lib/utils";

type SearchResults = {
  products: Card[];
  archive: { href: string; title: string }[];
};

export function HeaderSearch({
  overlay,
  show,
  hoverClass,
}: {
  overlay: boolean;
  show: boolean;
  hoverClass: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<SearchResults | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const id = window.setTimeout(() => inputRef.current?.focus(), 80);
    return () => window.clearTimeout(id);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  useEffect(() => {
    const trimmed = query.trim();
    if (!open || !trimmed) {
      setResults(null);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    const timer = window.setTimeout(() => {
      api<SearchResults>(`/api/search?q=${encodeURIComponent(trimmed)}`)
        .then((data) => {
          if (!cancelled) setResults(data);
        })
        .catch(() => {
          if (!cancelled) setResults({ products: [], archive: [] });
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, 220);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [open, query]);

  const hasQuery = query.trim().length > 0;
  const totalCount = (results?.products.length || 0) + (results?.archive.length || 0);

  return (
    <div
      ref={wrapRef}
      className={cn("header-search", open && "is-open", overlay && "is-overlay", !show && "is-collapsed")}
    >
      <div className="header-search__box">
        <input
          ref={inputRef}
          type="search"
          className="header-search__input"
          placeholder="Search works and exhibitions..."
          aria-label="Search works and exhibitions"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          tabIndex={open ? 0 : -1}
        />
        {hasQuery && (
          <button
            type="button"
            className="header-search__clear"
            aria-label="Clear search"
            onClick={() => {
              setQuery("");
              inputRef.current?.focus();
            }}
          >
            ×
          </button>
        )}
      </div>

      <button
        type="button"
        className={cn("header-icon grid place-items-center", hoverClass, !show && "is-collapsed")}
        aria-label={open ? "Close search" : "Search"}
        aria-expanded={open}
        tabIndex={show ? undefined : -1}
        aria-hidden={!show}
        onClick={() => setOpen((prev) => !prev)}
      >
        <Icon name="search" className="h-[var(--icon-glyph)] w-[var(--icon-glyph)]" />
      </button>

      {open && hasQuery && (
        <div className="header-search__dropdown" role="region" aria-label="Search results">
          {loading ? (
            <p className="header-search__status">Searching…</p>
          ) : totalCount === 0 ? (
            <p className="header-search__status">No matching works or exhibitions.</p>
          ) : (
            <div className="header-search__results">
              {results && results.products.length > 0 && (
                <div className="header-search__group">
                  <p className="header-search__group-label">Works</p>
                  <ul>
                    {results.products.slice(0, 6).map((item) => (
                      <li key={item.id}>
                        <Link
                          href={`/works/${item.slug}`}
                          className="header-search__item"
                          onClick={() => setOpen(false)}
                        >
                          {item.image ? (
                            <img src={item.image} alt={item.imageAlt} className="header-search__thumb" />
                          ) : (
                            <span className="header-search__thumb header-search__thumb--empty" aria-hidden />
                          )}
                          <span className="header-search__item-copy">
                            <span className="header-search__item-title">{item.title}</span>
                            <span className="header-search__item-meta">{item.category}</span>
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {results && results.archive.length > 0 && (
                <div className="header-search__group">
                  <p className="header-search__group-label">Exhibitions & Archive</p>
                  <ul>
                    {results.archive.slice(0, 4).map((entry) => (
                      <li key={entry.href}>
                        <Link
                          href={entry.href}
                          className="header-search__item header-search__item--text"
                          onClick={() => setOpen(false)}
                        >
                          <span className="header-search__item-title">{entry.title}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
