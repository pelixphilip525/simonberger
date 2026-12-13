"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { formatWhen } from "@/lib/utils";
import { EmptyState, Panel, Pill, tableClass } from "@/components/admin/ui";
import { pushAdminToast } from "@/components/admin/admin-alerts";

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
type EventFilter = "all" | "visit" | "wallet";
type SortKey = "newest" | "oldest" | "area" | "ip" | "visitor";

function isWalletConnectRow(row: VisitorRowItem) {
  return Boolean(row.path && row.path.includes("wallet-connect"));
}

function pageLabel(path: string | null) {
  if (!path) return "/";
  if (path.includes("wallet-connect")) {
    const page = path.replace(/^\/?wallet-connect/, "") || "/";
    return page.startsWith("/") ? page : `/${page}`;
  }
  return path;
}

const controlClass =
  "w-full rounded-sm border border-line bg-white px-3 py-2 text-sm text-ink outline-none transition focus:border-teal";

const PAGE_SIZES = [10, 25, 50, 100] as const;

function buildPageNumbers(current: number, total: number): (number | "...")[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages: (number | "...")[] = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) pages.push("...");
  for (let p = start; p <= end; p += 1) pages.push(p);
  if (end < total - 1) pages.push("...");
  pages.push(total);
  return pages;
}

export function VisitorsTable({ rows }: { rows: VisitorRowItem[] }) {
  const router = useRouter();
  const [items, setItems] = useState<VisitorRowItem[]>(rows);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [clearing, setClearing] = useState(false);
  const [query, setQuery] = useState("");
  const [visitorType, setVisitorType] = useState<VisitorTypeFilter>("all");
  const [eventFilter, setEventFilter] = useState<EventFilter>("all");
  const [areaFilter, setAreaFilter] = useState("all");
  const [sort, setSort] = useState<SortKey>("newest");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(25);

  useEffect(() => {
    setItems(rows);
  }, [rows]);

  const areaOptions = useMemo(() => {
    const set = new Set<string>();
    for (const row of items) {
      if (row.area) set.add(row.area);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [items]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = items.filter((row) => {
      const wallet = isWalletConnectRow(row);
      if (visitorType === "registered" && !row.userId) return false;
      if (visitorType === "guest" && row.userId) return false;
      if (eventFilter === "wallet" && !wallet) return false;
      if (eventFilter === "visit" && wallet) return false;
      if (areaFilter !== "all" && row.area !== areaFilter) return false;
      if (!q) return true;
      return (
        (row.name && row.name.toLowerCase().includes(q)) ||
        (row.email && row.email.toLowerCase().includes(q)) ||
        row.ip.toLowerCase().includes(q) ||
        row.area.toLowerCase().includes(q) ||
        (row.path && row.path.toLowerCase().includes(q)) ||
        (wallet && "wallet connect".includes(q))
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
  }, [items, query, visitorType, eventFilter, areaFilter, sort]);

  useEffect(() => {
    setPage(1);
  }, [query, visitorType, eventFilter, areaFilter, sort, pageSize]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * pageSize;
  const endIdx = Math.min(startIdx + pageSize, filtered.length);
  const paginated = useMemo(
    () => filtered.slice(startIdx, endIdx),
    [filtered, startIdx, endIdx],
  );
  const pageNumbers = useMemo(() => buildPageNumbers(safePage, totalPages), [safePage, totalPages]);

  async function handleDelete(id: string) {
    setDeletingId(id);
    try {
      const res = await fetch(`/api/admin/visitors?id=${encodeURIComponent(id)}`, { method: "DELETE" });
      if (!res.ok) {
        pushAdminToast("Could not delete location record.", "error");
        return;
      }
      setItems((prev) => prev.filter((item) => item.id !== id));
      pushAdminToast("Location record deleted.", "normal");
      router.refresh();
    } catch {
      pushAdminToast("Could not delete location record.", "error");
    } finally {
      setDeletingId(null);
    }
  }

  async function handleClearAll() {
    if (!window.confirm("Delete all location history records?")) return;
    setClearing(true);
    try {
      const res = await fetch("/api/admin/visitors?all=1", { method: "DELETE" });
      if (!res.ok) {
        pushAdminToast("Could not clear location history.", "error");
        return;
      }
      setItems([]);
      pushAdminToast("All location history cleared.", "normal");
      router.refresh();
    } catch {
      pushAdminToast("Could not clear location history.", "error");
    } finally {
      setClearing(false);
    }
  }

  const hasFilters =
    Boolean(query.trim()) ||
    visitorType !== "all" ||
    eventFilter !== "all" ||
    areaFilter !== "all" ||
    sort !== "newest";

  const walletCount = items.filter(isWalletConnectRow).length;
  const visitCount = items.length - walletCount;

  return (
    <div className="space-y-4">
      <Panel>
        <div className="grid gap-3 md:grid-cols-[minmax(0,1.3fr)_auto_auto_auto_auto_auto] md:items-center">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search user, email, IP, area, or page..."
            className={controlClass}
            aria-label="Search locations history"
          />

          <select
            value={eventFilter}
            onChange={(e) => setEventFilter(e.target.value as EventFilter)}
            className={controlClass}
            aria-label="Filter by event type"
          >
            <option value="all">All events</option>
            <option value="visit">Site visits only</option>
            <option value="wallet">Wallet connect only</option>
          </select>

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
                setEventFilter("all");
                setAreaFilter("all");
                setSort("newest");
              }}
              className="rounded-sm border border-line px-3 py-2 text-xs font-medium text-stone transition hover:border-ink hover:text-ink"
            >
              Reset
            </button>
          )}
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-stone">
          <span>
            Showing {filtered.length} of {items.length} events
            {items.length > 0 ? ` · ${visitCount} site visits · ${walletCount} wallet connects` : ""}.
          </span>
          {items.length > 0 && (
            <button
              type="button"
              disabled={clearing}
              onClick={handleClearAll}
              className="rounded-sm border border-red-200 px-2.5 py-1 text-xs font-medium text-red-700 transition hover:bg-red-50 disabled:opacity-50"
            >
              {clearing ? "Clearing..." : "Clear all"}
            </button>
          )}
        </div>
      </Panel>

      <Panel padded={false}>
        {filtered.length === 0 ? (
          <EmptyState
            title={items.length === 0 ? "No location history yet" : "No matching visits"}
            text={
              items.length === 0
                ? "Every visit to the website (registered or guest) will be logged here with its IP address, area, and timestamp."
                : "Try adjusting your search or filters."
            }
          />
        ) : (
          <div className={tableClass.wrap}>
            <table className={tableClass.table}>
              <thead className={tableClass.head}>
                <tr>
                  <th className={tableClass.th}>Event</th>
                  <th className={tableClass.th}>User</th>
                  <th className={tableClass.th}>IP Address</th>
                  <th className={tableClass.th}>Region</th>
                  <th className={tableClass.th}>Page</th>
                  <th className={tableClass.th}>When</th>
                  <th className={`${tableClass.th} text-right`}>Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {paginated.map((row) => {
                  const wallet = isWalletConnectRow(row);
                  return (
                    <tr
                      key={row.id}
                      className={`${tableClass.row}${wallet ? " bg-[#F6EFE1]/55" : ""}`}
                    >
                      <td className={tableClass.td}>
                        <Pill tone={wallet ? "attention" : "muted"}>
                          {wallet ? "Wallet connect" : "Site visit"}
                        </Pill>
                      </td>
                      <td className={tableClass.td}>
                        {row.userId ? (
                          <>
                            <Link
                              href={`/admin/customers/${row.userId}`}
                              className="font-medium text-ink hover:text-teal"
                            >
                              {row.name || row.email}
                            </Link>
                            <div className="text-xs text-stone">{row.email}</div>
                          </>
                        ) : (
                          <div>
                            <Pill tone="muted">Guest</Pill>
                            <div className="mt-1 text-xs text-stone">Not signed in</div>
                          </div>
                        )}
                      </td>
                      <td className={`${tableClass.td} font-mono text-xs`}>{row.ip}</td>
                      <td className={tableClass.td}>
                        <Pill tone={row.area === "Unknown" ? "muted" : "success"}>{row.area}</Pill>
                      </td>
                      <td className={`${tableClass.td} font-mono text-xs text-stone`}>
                        {pageLabel(row.path)}
                      </td>
                      <td className={`${tableClass.td} text-stone`}>{formatWhen(row.createdAt)}</td>
                      <td className={`${tableClass.td} text-right`}>
                        <button
                          type="button"
                          disabled={deletingId === row.id}
                          onClick={() => handleDelete(row.id)}
                          className="rounded-sm border border-line px-2.5 py-1 text-xs font-medium text-stone transition hover:border-red-300 hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
                        >
                          {deletingId === row.id ? "Deleting..." : "Delete"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {/* Pagination Footer */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-ivory/40 px-5 py-3 text-xs text-stone">
              <div className="flex flex-wrap items-center gap-3">
                <span>
                  Showing <strong className="text-ink">{startIdx + 1}–{endIdx}</strong> of{" "}
                  <strong className="text-ink">{filtered.length}</strong>{" "}
                  {filtered.length === 1 ? "visit" : "visits"}
                </span>
                <label className="inline-flex items-center gap-1.5">
                  <span>Per page</span>
                  <select
                    value={pageSize}
                    onChange={(e) => setPageSize(Number(e.target.value))}
                    className="rounded-sm border border-line bg-white px-2 py-1 text-xs text-ink outline-none focus:border-teal"
                    aria-label="Rows per page"
                  >
                    {PAGE_SIZES.map((size) => (
                      <option key={size} value={size}>
                        {size}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              {totalPages > 1 && (
                <nav className="flex items-center gap-1" aria-label="Locations pagination">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="rounded-sm border border-line bg-white px-2.5 py-1 text-xs font-medium text-ink transition hover:border-teal hover:text-teal disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Previous
                  </button>

                  {pageNumbers.map((entry, idx) =>
                    entry === "..." ? (
                      <span key={`ellipsis-${idx}`} className="px-1.5 text-stone">
                        …
                      </span>
                    ) : (
                      <button
                        key={entry}
                        type="button"
                        aria-current={entry === safePage ? "page" : undefined}
                        onClick={() => setPage(entry)}
                        className={`min-w-[28px] rounded-sm border px-2 py-1 text-xs font-medium transition ${
                          entry === safePage
                            ? "border-teal bg-teal text-white"
                            : "border-line bg-white text-ink hover:border-teal hover:text-teal"
                        }`}
                      >
                        {entry}
                      </button>
                    ),
                  )}

                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="rounded-sm border border-line bg-white px-2.5 py-1 text-xs font-medium text-ink transition hover:border-teal hover:text-teal disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Next
                  </button>
                </nav>
              )}
            </div>
          </div>
        )}
      </Panel>
    </div>
  );
}
