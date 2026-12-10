"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { formatWhen } from "@/lib/utils";
import { EmptyState, Panel, Pill, tableClass } from "@/components/admin/ui";

const controlClass =
  "w-full rounded-sm border border-line bg-white px-3 py-2 text-sm text-ink outline-none transition focus:border-teal";

export type VisitorRowItem = {
  id: string;
  userId: string | null;
  name: string | null;
  email: string | null;
  ip: string;
  country: string | null;
  area: string;
  path: string | null;
  createdAt: string;
};

type VisitorTypeFilter = "all" | "registered" | "guest";
type SortKey = "newest" | "oldest" | "area" | "ip" | "visitor";

export function VisitorsTable({ rows }: { rows: VisitorRowItem[] }) {
  const [query, setQuery] = useState("");
  const [visitorType, setVisitorType] = useState<VisitorTypeFilter>("all");
  const [areaFilter, setAreaFilter] = useState("all");
  const [sort, setSort] = useState<SortKey>("newest");

  const areaOptions = useMemo(() => {
    const set = new Set<string>();
    for (const row of rows) {
      if (row.area) set.add(row.area);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [rows]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = rows.filter((row) => {
      if (visitorType === "registered" && !row.userId) return false;
      if (visitorType === "guest" && row.userId) return false;
      if (areaFilter !== "all" && row.area !== areaFilter) return false;
      if (!q) return true;
      return (
        (row.name && row.name.toLowerCase().includes(q)) ||
        (row.email && row.email.toLowerCase().includes(q)) ||
        row.ip.toLowerCase().includes(q) ||
        row.area.toLowerCase().includes(q) ||
        (row.path && row.path.toLowerCase().includes(q))
      );
    });

    const sorted = [...list];
    sorted.sort((a, b) => {
      switch (sort) {
        case "oldest":
          return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        case "area":
          return a.area.localeCompare(b.area);
        case "ip":
          return a.ip.localeCompare(b.ip);
        case "visitor": {
          const av = a.name || a.email || "Guest";
          const bv = b.name || b.email || "Guest";
          return av.localeCompare(bv);
        }
        case "newest":
        default:
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
    });
    return sorted;
  }, [rows, query, visitorType, areaFilter, sort]);

  const hasFilters = Boolean(query.trim()) || visitorType !== "all" || areaFilter !== "all" || sort !== "newest";

  return (
    <div className="space-y-4">
      <Panel>
        <div className="grid gap-3 md:grid-cols-[minmax(0,1.4fr)_auto_auto_auto_auto] md:items-center">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search user, email, IP, area, or page..."
            className={controlClass}
            aria-label="Search locations history"
          />

          <select
            value={visitorType}
            onChange={(e) => setVisitorType(e.target.value as VisitorTypeFilter)}
            className={controlClass}
            aria-label="Filter by visitor type"
          >
            <option value="all">All visitors</option>
            <option value="registered">Registered only</option>
            <option value="guest">Guests only</option>
          </select>

          <select
            value={areaFilter}
            onChange={(e) => setAreaFilter(e.target.value)}
            className={controlClass}
            aria-label="Filter by area"
          >
            <option value="all">All areas</option>
            {areaOptions.map((area) => (
              <option key={area} value={area}>
                {area}
              </option>
            ))}
          </select>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortKey)}
            className={controlClass}
            aria-label="Sort locations history"
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="area">Area (A–Z)</option>
            <option value="ip">IP address (A–Z)</option>
            <option value="visitor">Visitor (A–Z)</option>
          </select>

          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setVisitorType("all");
                setAreaFilter("all");
                setSort("newest");
              }}
              className="rounded-sm border border-line px-3 py-2 text-xs font-medium text-stone transition hover:border-ink hover:text-ink"
            >
              Reset
            </button>
          )}
        </div>
        <p className="mt-3 text-xs text-stone">
          Showing {filtered.length} of {rows.length} {rows.length === 1 ? "visit" : "visits"}.
        </p>
      </Panel>

      <Panel padded={false}>
        {filtered.length === 0 ? (
          <EmptyState
            title={rows.length === 0 ? "No location history yet" : "No matching visits"}
            text={
              rows.length === 0
                ? "Every visit to the website (registered or guest) will be logged here with its IP address, area, and timestamp."
                : "Try adjusting your search or filters."
            }
          />
        ) : (
          <div className={tableClass.wrap}>
            <table className={tableClass.table}>
              <thead className={tableClass.head}>
                <tr>
                  <th className={tableClass.th}>Visitor</th>
                  <th className={tableClass.th}>IP Address</th>
                  <th className={tableClass.th}>Area</th>
                  <th className={tableClass.th}>Page</th>
                  <th className={tableClass.th}>Visited At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filtered.map((row) => (
                  <tr key={row.id} className={tableClass.row}>
                    <td className={tableClass.td}>
                      {row.userId ? (
                        <>
                          <Link href={`/admin/customers/${row.userId}`} className="font-medium text-ink hover:text-teal">
                            {row.name || row.email}
                          </Link>
                          <div className="text-xs text-stone">{row.email}</div>
                        </>
                      ) : (
                        <Pill tone="muted">Guest</Pill>
                      )}
                    </td>
                    <td className={`${tableClass.td} font-mono text-xs`}>{row.ip}</td>
                    <td className={tableClass.td}>
                      <Pill tone={row.area === "Unknown" ? "muted" : "success"}>{row.area}</Pill>
                    </td>
                    <td className={`${tableClass.td} font-mono text-xs text-stone`}>{row.path || "/"}</td>
                    <td className={`${tableClass.td} text-stone`}>{formatWhen(row.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}
