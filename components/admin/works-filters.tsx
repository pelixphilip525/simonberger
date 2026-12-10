"use client";

import Link from "next/link";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { Icon } from "@/components/icons";

type CategoryOption = { id: string; name: string };

const SANS = "font-[family-name:var(--font-gallery-sans),Arial,sans-serif]";

export function WorksFilters({ categories }: { categories: CategoryOption[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  const qParam = searchParams.get("q") ?? "";
  const category = searchParams.get("category") ?? "";
  const [query, setQuery] = useState(qParam);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setQuery(qParam);
  }, [qParam]);

  useEffect(() => {
    if (!menuOpen) return;
    function onOutside(event: MouseEvent) {
      if (!dropdownRef.current?.contains(event.target as Node)) setMenuOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setMenuOpen(false);
    }
    document.addEventListener("mousedown", onOutside);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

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

  const activeCategoryLabel =
    categories.find((item) => item.id === category)?.name ?? "All types";

  return (
    <div
      className={`flex min-w-0 flex-wrap items-center gap-3 ${pending ? "opacity-75" : ""}`}
    >
      {/* Search works */}
      <div className="relative w-full min-w-[180px] flex-1 sm:w-[280px] sm:flex-none xl:w-[300px]">
        <label htmlFor="works-catalogue-search" className="sr-only">
          Search works
        </label>
        <Icon
          name="search"
          className="pointer-events-none absolute left-[14px] top-1/2 h-5 w-5 -translate-y-1/2 text-[#62645F]"
        />
        <input
          id="works-catalogue-search"
          type="search"
          value={query}
          placeholder="Search works..."
          className={`h-[48px] w-full rounded-[10px] border border-[#D7D2CC] bg-[#FCFAF7] pl-[46px] pr-10 ${SANS} text-[14px] font-normal text-[#171917] placeholder:text-[#777A74] outline-none transition duration-180 focus:border-[#103F38] focus:shadow-[0_0_0_3px_rgba(16,63,56,0.12)]`}
          onChange={(event) => {
            const value = event.target.value;
            setQuery(value);
            if (timerRef.current) clearTimeout(timerRef.current);
            timerRef.current = setTimeout(() => {
              update({ q: value.trim() });
            }, 250);
          }}
        />
        {query && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              setQuery("");
              if (timerRef.current) clearTimeout(timerRef.current);
              update({ q: "" });
            }}
            className="absolute right-2.5 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-[#62645F] transition hover:bg-[#E9EDE6] hover:text-[#171917]"
          >
            <Icon name="close" className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Category filter + New work button */}
      <div className="flex w-full items-center gap-3 sm:w-auto">
        <div ref={dropdownRef} className="relative flex-1 sm:flex-none">
          <button
            type="button"
            aria-label="Filter by category"
            aria-haspopup="listbox"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
            className={`inline-flex h-[48px] w-full min-w-[160px] items-center justify-between gap-2.5 rounded-[10px] border border-[#D7D2CC] bg-[#FAF7F3] px-[14px] ${SANS} text-[14px] font-medium text-[#454945] transition duration-180 hover:border-[#103F38] focus-visible:border-[#103F38] focus-visible:shadow-[0_0_0_3px_rgba(16,63,56,0.12)] focus-visible:outline-none sm:w-[180px]`}
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <Icon name="listFilter" className="h-[18px] w-[18px] shrink-0 text-[#62645F]" />
              <span className="truncate">{activeCategoryLabel}</span>
            </span>
            <Icon
              name="chevronDown"
              className={`h-4 w-4 shrink-0 text-[#62645F] transition-transform duration-150 ${menuOpen ? "rotate-180" : ""}`}
            />
          </button>

          {menuOpen && (
            <ul
              role="listbox"
              aria-label="Artwork categories"
              className="absolute left-0 top-[calc(100%+6px)] z-40 min-w-[200px] rounded-[10px] border border-[#DEDAD4] bg-[#FAF7F3] p-1.5 shadow-[0_8px_24px_rgba(36,30,23,0.08)] sm:left-auto sm:right-0"
            >
              {[
                { id: "", name: "All types" },
                ...categories,
              ].map((option) => {
                const selected = category === option.id;
                return (
                  <li key={option.id || "all"} role="option" aria-selected={selected}>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        update({ category: option.id });
                      }}
                      className={`flex min-h-[40px] w-full items-center justify-between gap-3 rounded-[6px] px-3 text-left ${SANS} text-[14px] transition-colors duration-150 hover:bg-[#E9EDE6] ${
                        selected ? "font-medium text-[#103F38]" : "font-normal text-[#454945]"
                      }`}
                    >
                      <span className="truncate">{option.name}</span>
                      {selected && <Icon name="check" className="h-4 w-4 shrink-0 text-[#103F38]" />}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <Link
          href="/admin/products/new"
          className={`inline-flex h-[48px] min-w-[144px] shrink-0 items-center justify-center gap-2.5 rounded-[10px] border border-transparent bg-[#103F38] px-5 ${SANS} text-[14px] font-semibold text-white transition-colors duration-180 hover:bg-[#185349] active:bg-[#0B302A] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#103F38]`}
        >
          <Icon name="plus" className="h-5 w-5 shrink-0" />
          <span>New work</span>
        </Link>
      </div>
    </div>
  );
}
