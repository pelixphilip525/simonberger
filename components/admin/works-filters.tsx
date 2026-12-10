"use client";

import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { Icon } from "@/components/icons";

type CategoryOption = { id: string; name: string };

const STATUS_OPTIONS = [
  { value: "", label: "Status: All" },
  { value: "AVAILABLE", label: "Status: Available" },
  { value: "ON_REQUEST", label: "Status: On request" },
  { value: "RESERVED", label: "Status: Reserved" },
  { value: "SOLD", label: "Status: Sold" },
  { value: "HIDDEN", label: "Status: Hidden" },
];

const SORT_OPTIONS = [
  { value: "title-asc", label: "Sort: Title (A–Z)" },
  { value: "title-desc", label: "Sort: Title (Z–A)" },
  { value: "newest", label: "Sort: Newest" },
  { value: "manual", label: "Sort: Catalogue order" },
];

const controlClass =
  "h-11 w-full rounded-lg border border-line bg-card px-3.5 text-sm text-ink outline-none transition focus:border-teal";

export function WorksFilters({ categories }: { categories: CategoryOption[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const qParam = searchParams.get("q") ?? "";
  const status = searchParams.get("status") ?? "";
  const category = searchParams.get("category") ?? "";
  const sort = searchParams.get("sort") ?? "title-asc";
  const [query, setQuery] = useState(qParam);

  useEffect(() => {
    setQuery(qParam);
  }, [qParam]);

  const update = useCallback(
    (patch: Record<string, string>) => {
      const next = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(patch)) {
        if (!value) next.delete(key);
        else next.set(key, value);
      }
      const qs = next.toString();
      startTransition(() => {
        router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
      });
    },
    [pathname, router, searchParams],
  );

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  return (
    <div
      className={`flex min-w-0 items-center gap-3 overflow-x-auto pb-0.5 ${pending ? "opacity-70" : ""}`}
    >
      <label className="relative min-w-[12rem] flex-1">
        <span className="sr-only">Search works</span>
        <Icon
          name="search"
          className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone"
        />
        <input
          type="search"
          value={query}
          placeholder="Search works..."
          className={`${controlClass} pl-10`}
          onChange={(event) => {
            const value = event.target.value;
            setQuery(value);
            if (timerRef.current) clearTimeout(timerRef.current);
            timerRef.current = setTimeout(() => {
              update({ q: value.trim() });
            }, 250);
          }}
        />
      </label>

      <select
        aria-label="Filter by status"
        className={`${controlClass} w-[10.5rem] shrink-0`}
        value={status}
        onChange={(event) => update({ status: event.target.value })}
      >
        {STATUS_OPTIONS.map((option) => (
          <option key={option.value || "all"} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>

      <select
        aria-label="Filter by category"
        className={`${controlClass} w-[10.5rem] shrink-0`}
        value={category}
        onChange={(event) => update({ category: event.target.value })}
      >
        <option value="">Category: All</option>
        {categories.map((item) => (
          <option key={item.id} value={item.id}>
            Category: {item.name}
          </option>
        ))}
      </select>

      <select
        aria-label="Sort works"
        className={`${controlClass} w-[12rem] shrink-0`}
        value={sort}
        onChange={(event) => update({ sort: event.target.value })}
      >
        {SORT_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}
