"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "@/components/icons";
import { cn } from "@/lib/utils";

const FILTER_KEYS = ["q", "category", "availability", "size", "sort"] as const;
type FilterKey = (typeof FILTER_KEYS)[number];
type Draft = Record<FilterKey, string>;

function emptyDraft(): Draft {
  return { q: "", category: "", availability: "", size: "", sort: "" };
}

function draftFromParams(params: { get(name: string): string | null }, hideCategory: boolean): Draft {
  const next = emptyDraft();
  for (const key of FILTER_KEYS) {
    if (hideCategory && key === "category") continue;
    next[key] = params.get(key) || "";
  }
  return next;
}

function activeFilterCount(draft: Draft, hideCategory: boolean) {
  const keys = (hideCategory
    ? ["q", "availability", "size"]
    : ["q", "category", "availability", "size"]) as FilterKey[];
  return keys.filter((key) => Boolean(draft[key])).length + (draft.sort ? 1 : 0);
}

function sameDraft(a: Draft, b: Draft, hideCategory: boolean) {
  return FILTER_KEYS.every((key) => {
    if (hideCategory && key === "category") return true;
    return a[key] === b[key];
  });
}

export function WorksToolbar({
  categories,
  base = "/works",
  resultCount,
  hideCategory = false,
  softNavigate,
  queryString,
}: {
  categories: { slug: string; name: string }[];
  base?: string;
  resultCount?: number;
  /** Collection pages already define the set — category would conflict with the page title. */
  hideCategory?: boolean;
  /** Soft client navigation — keeps page chrome painted while the grid reloads. */
  softNavigate?: (query: URLSearchParams) => void;
  /** When soft-navigating, parent owns the canonical query string. */
  queryString?: string;
}) {
  const router = useRouter();
  const routeParams = useSearchParams();
  const params = useMemo(() => {
    if (typeof queryString === "string") return new URLSearchParams(queryString);
    return routeParams;
  }, [queryString, routeParams]);
  const committed = useMemo(() => draftFromParams(params, hideCategory), [params, hideCategory]);
  const [draft, setDraft] = useState<Draft>(committed);
  const [open, setOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setDraft(committed);
  }, [committed]);

  // Drop stale category params on collection pages so the UI cannot contradict the title.
  useEffect(() => {
    if (!hideCategory || !params.get("category")) return;
    const next = new URLSearchParams(params.toString());
    next.delete("category");
    if (softNavigate) {
      softNavigate(next);
      return;
    }
    const qs = next.toString();
    router.replace(qs ? `${base}?${qs}` : base);
  }, [base, hideCategory, params, router, softNavigate]);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const pushDraft = useCallback(
    (next: Draft) => {
      const query = new URLSearchParams();
      for (const key of FILTER_KEYS) {
        if (hideCategory && key === "category") continue;
        if (next[key]) query.set(key, next[key]);
      }
      if (softNavigate) {
        softNavigate(query);
        return;
      }
      const qs = query.toString();
      router.push(qs ? `${base}?${qs}` : base);
    },
    [base, hideCategory, router, softNavigate],
  );

  const committedRef = useRef(committed);
  committedRef.current = committed;

  const schedule = useCallback(
    (next: Draft) => {
      setDraft(next);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        if (!sameDraft(next, committedRef.current, hideCategory)) pushDraft(next);
      }, 500);
    },
    [hideCategory, pushDraft],
  );

  function setField(key: FilterKey, value: string) {
    schedule({ ...draft, [key]: value });
  }

  function clearFilters() {
    if (timer.current) clearTimeout(timer.current);
    const next = emptyDraft();
    setDraft(next);
    pushDraft(next);
  }

  const activeCount = activeFilterCount(draft, hideCategory);
  const filtersActive = activeCount > 0;

  return (
    <div className={cn("works-filter", filtersActive && "is-active", hideCategory && "works-filter--no-category")}>
      <div className="works-filter__bar">
        <div className="works-filter__lead">
          <Icon name="sliders" className="works-filter__lead-icon" />
          <div className="works-filter__lead-copy">
            <span className="works-filter__lead-title">Filter Works</span>
            {filtersActive ? (
              <span className="works-filter__badge" aria-live="polite">
                {activeCount} active
                {typeof resultCount === "number" ? ` · ${resultCount}` : ""}
              </span>
            ) : null}
          </div>
          <button type="button" className="works-filter__toggle" onClick={() => setOpen((value) => !value)}>
            {open ? "Hide" : "Show"}
          </button>
        </div>

        <div className={cn("works-filter__controls", open && "is-open")}>
          <label className={cn("works-filter__field works-filter__field--search", draft.q && "is-set")}>
            <span className="works-filter__label">Search</span>
            <span className="works-filter__control">
              <Icon name="search" className="works-filter__search-icon" />
              <input
                value={draft.q}
                placeholder="Title or keyword"
                onChange={(event) => setField("q", event.target.value)}
              />
            </span>
          </label>

          {!hideCategory ? (
            <FilterSelect
              label="Category"
              value={draft.category}
              onChange={(value) => setField("category", value)}
              options={categories.map((item) => [item.slug, item.name])}
            />
          ) : null}

          <FilterSelect
            label="Availability"
            value={draft.availability}
            onChange={(value) => setField("availability", value)}
            options={[
              ["ON_REQUEST", "Price on request"],
              ["AVAILABLE", "Available"],
              ["SOLD", "Sold"],
            ]}
          />
          <FilterSelect
            label="Dimensions"
            value={draft.size}
            onChange={(value) => setField("size", value)}
            options={[
              ["known", "Dimensions recorded"],
              ["unknown", "Dimensions not recorded"],
              ["small", "Up to 50 cm"],
              ["medium", "Up to 100 cm"],
              ["large", "Over 100 cm"],
            ]}
          />
          <FilterSelect
            label="Sort"
            value={draft.sort}
            onChange={(value) => setField("sort", value)}
            options={[
              ["featured", "Featured"],
              ["title", "Title"],
              ["year", "Year"],
              ["price-asc", "Price, low"],
              ["price-desc", "Price, high"],
            ]}
            action={
              filtersActive ? (
                <button type="button" className="works-filter__clear" onClick={clearFilters}>
                  Clear filters
                </button>
              ) : (
                <span className="works-filter__clear-spacer" aria-hidden />
              )
            }
          />
        </div>
      </div>
    </div>
  );
}

function FilterSelect({
  label,
  value,
  onChange,
  options,
  action,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: string[][];
  action?: React.ReactNode;
}) {
  return (
    <div className={cn("works-filter__field", value && "is-set")}>
      <div className="works-filter__label-row">
        <span className="works-filter__label" id={`filter-${label.toLowerCase()}`}>
          {label}
        </span>
        {action}
      </div>
      <span className="works-filter__control">
        <select
          aria-labelledby={`filter-${label.toLowerCase()}`}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        >
          <option value="">All</option>
          {options.map(([optionValue, optionLabel]) => (
            <option key={optionValue} value={optionValue}>
              {optionLabel}
            </option>
          ))}
        </select>
      </span>
    </div>
  );
}
