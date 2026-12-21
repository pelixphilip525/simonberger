"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import type { Card } from "@/lib/catalog";
import { ProductGrid } from "@/components/product-card";
import { ProductGridSkeleton } from "@/components/product-grid-skeleton";
import { PageHero } from "@/components/ui";
import { WorksToolbar } from "@/components/works-toolbar";
import { cn } from "@/lib/utils";

export type WorksExplorerInitial = {
  products: Card[];
  total: number;
  pages: number;
  page: number;
  title: string;
  text: string;
  query: string;
};

type WorksResponse = {
  products: Card[];
  total: number;
  pages: number;
  page: number;
  title: string;
  text: string;
};

function buildHref(base: string, query: URLSearchParams, page?: number) {
  const next = new URLSearchParams(query);
  if (page && page > 1) next.set("page", String(page));
  else next.delete("page");
  const qs = next.toString();
  return qs ? `${base}?${qs}` : base;
}

function cacheKey(base: string, collectionSlug: string | undefined, query: string) {
  return `${base}|${collectionSlug || ""}|${query}`;
}

export function WorksExplorer({
  base = "/works",
  collectionSlug,
  categories,
  hideCategory = false,
  kicker = "Collection",
  initial,
}: {
  base?: string;
  collectionSlug?: string;
  categories: { slug: string; name: string }[];
  hideCategory?: boolean;
  kicker?: string;
  initial: WorksExplorerInitial;
}) {
  const [title, setTitle] = useState(initial.title);
  const [text, setText] = useState(initial.text);
  const [products, setProducts] = useState(initial.products);
  const [total, setTotal] = useState(initial.total);
  const [pages, setPages] = useState(initial.pages);
  const [page, setPage] = useState(initial.page);
  const [query, setQuery] = useState(initial.query);
  const [pending, setPending] = useState(false);
  const [awaitingUrl, setAwaitingUrl] = useState(false);
  const [, startTransition] = useTransition();
  const requestId = useRef(0);
  const abortRef = useRef<AbortController | null>(null);
  const cacheRef = useRef(new Map<string, WorksResponse>());
  const skipFirst = useRef(true);

  const params = useMemo(() => new URLSearchParams(query), [query]);

  const apply = useCallback((data: WorksResponse, nextQuery: string) => {
    startTransition(() => {
      setProducts(data.products);
      setTotal(data.total);
      setPages(data.pages);
      setPage(data.page);
      setTitle(data.title);
      setText(data.text);
      setQuery(nextQuery);
    });
  }, []);

  const load = useCallback(
    async (nextQuery: string, opts?: { replaceUrl?: boolean; href?: string }) => {
      const id = ++requestId.current;
      const key = cacheKey(base, collectionSlug, nextQuery);
      const cached = cacheRef.current.get(key);
      if (cached) {
        apply(cached, nextQuery);
        setPending(false);
        if (opts?.replaceUrl !== false) {
          const href = opts?.href ?? buildHref(base, new URLSearchParams(nextQuery), cached.page);
          window.history.replaceState(window.history.state, "", href);
        }
      } else {
        setPending(true);
      }

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const search = new URLSearchParams(nextQuery);
        if (collectionSlug) search.set("collection", collectionSlug);
        const response = await fetch(`/api/works?${search.toString()}`, {
          credentials: "same-origin",
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Could not load works.");
        const data = (await response.json()) as WorksResponse;
        if (id !== requestId.current) return;
        cacheRef.current.set(key, data);
        apply(data, nextQuery);
        if (opts?.replaceUrl !== false) {
          const href = opts?.href ?? buildHref(base, new URLSearchParams(nextQuery), data.page);
          window.history.replaceState(window.history.state, "", href);
        }
      } catch (error) {
        if (controller.signal.aborted) {
          if (id === requestId.current) setPending(false);
          return;
        }
        if (id === requestId.current) setPending(false);
        return;
      }
      if (id === requestId.current) setPending(false);
    },
    [apply, base, collectionSlug],
  );

  useEffect(() => {
    cacheRef.current.set(cacheKey(base, collectionSlug, initial.query), {
      products: initial.products,
      total: initial.total,
      pages: initial.pages,
      page: initial.page,
      title: initial.title,
      text: initial.text,
    });
  }, [base, collectionSlug, initial]);

  useEffect(() => {
    function onPopState() {
      const qs = window.location.search.replace(/^\?/, "");
      void load(qs, { replaceUrl: false });
    }
    window.addEventListener("popstate", onPopState);
    return () => {
      window.removeEventListener("popstate", onPopState);
      abortRef.current?.abort();
    };
  }, [load]);

  useEffect(() => {
    const qs = window.location.search.replace(/^\?/, "");
    if (qs && qs !== initial.query) {
      skipFirst.current = false;
      setAwaitingUrl(true);
      setPending(true);
      void load(qs, { replaceUrl: false }).finally(() => setAwaitingUrl(false));
      return;
    }
    setTitle(initial.title);
    setText(initial.text);
    setProducts(initial.products);
    setTotal(initial.total);
    setPages(initial.pages);
    setPage(initial.page);
    setQuery(initial.query);
  }, [initial, load]);

  const onSoftNavigate = useCallback(
    (next: URLSearchParams) => {
      next.delete("page");
      const qs = next.toString();
      const href = qs ? `${base}?${qs}` : base;
      window.history.pushState(window.history.state, "", href);
      void load(qs, { replaceUrl: false, href });
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    [base, load],
  );

  const goToPage = useCallback(
    (nextPage: number) => {
      if (nextPage === page) return;
      const next = new URLSearchParams(query);
      if (nextPage > 1) next.set("page", String(nextPage));
      else next.delete("page");
      const qs = next.toString();
      const href = buildHref(base, next, nextPage);
      window.history.pushState(window.history.state, "", href);
      void load(qs, { replaceUrl: false, href });
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    [base, load, page, query],
  );

  return (
    <>
      <PageHero kicker={kicker} title={title} text={text} />
      <WorksToolbar
        categories={categories}
        base={base}
        resultCount={total}
        hideCategory={hideCategory}
        softNavigate={onSoftNavigate}
        queryString={query}
      />
      <div className={cn("works-explorer__grid", pending && "is-pending")} aria-busy={pending || awaitingUrl || undefined}>
        {awaitingUrl ? <ProductGridSkeleton count={8} /> : <ProductGrid products={products} />}
      </div>
      {pages > 1 && (
        <nav className="works-pagination" aria-label="Pagination">
          {Array.from({ length: pages }, (_, index) => {
            const pageNumber = index + 1;
            const current = page === pageNumber;
            const href = buildHref(base, params, pageNumber);
            return (
              <Link
                key={pageNumber}
                href={href}
                className={current ? "works-pagination__btn is-active" : "works-pagination__btn"}
                aria-current={current ? "page" : undefined}
                aria-disabled={pending || undefined}
                onClick={(event) => {
                  event.preventDefault();
                  goToPage(pageNumber);
                }}
              >
                {pageNumber}
              </Link>
            );
          })}
        </nav>
      )}
    </>
  );
}
