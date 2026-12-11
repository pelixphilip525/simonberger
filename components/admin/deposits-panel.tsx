"use client";

import { useMemo, useState } from "react";
import type { BalanceDepositRow } from "@/lib/account-balance";
import { guessCryptoIcon } from "@/lib/crypto-methods";
import { CryptoIcon } from "@/components/crypto-icon";
import { EmptyState, Panel, Pill, btnPrimary, btnSecondary } from "@/components/admin/ui";
import { pushAdminToast } from "@/components/admin/admin-alerts";
import { formatUsd, formatWhen } from "@/lib/utils";

type StatusFilter = "ALL" | "PENDING" | "CREDITED" | "REJECTED";

function CopyableHashRow({
  label,
  value,
  copiedKey,
  copyId,
  onCopy,
}: {
  label: string;
  value: string;
  copiedKey: string | null;
  copyId: string;
  onCopy: (id: string, text: string) => void;
}) {
  const isCopied = copiedKey === copyId;
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-line/80 bg-white px-3 py-2">
      <div className="min-w-0 flex-1">
        <span className="mr-2 inline-block text-[10.5px] font-semibold uppercase tracking-[0.12em] text-stone">
          {label}
        </span>
        <span className="break-all font-mono text-[12px] text-ink">{value}</span>
      </div>
      <button
        type="button"
        onClick={() => onCopy(copyId, value)}
        className={`inline-flex shrink-0 items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11.5px] font-medium transition ${
          isCopied
            ? "border-teal/30 bg-[#E9EDE6] text-teal"
            : "border-line bg-ivory/60 text-ink hover:border-teal hover:text-teal"
        }`}
      >
        {isCopied ? (
          <>
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-3.5 w-3.5" aria-hidden>
              <path d="M3.5 8.5L6.5 11.5L12.5 4.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span>Copied</span>
          </>
        ) : (
          <>
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-3.5 w-3.5" aria-hidden>
              <rect x="5.5" y="5.5" width="7.5" height="7.5" rx="1.2" />
              <path d="M10.5 5.5V3.8A1.3 1.3 0 009.2 2.5H3.8A1.3 1.3 0 002.5 3.8v5.4a1.3 1.3 0 001.3 1.3h1.7" />
            </svg>
            <span>Copy</span>
          </>
        )}
      </button>
    </div>
  );
}

export function DepositsAdminPanel({ initial }: { initial: BalanceDepositRow[] }) {
  const [deposits, setDeposits] = useState<BalanceDepositRow[]>(initial);
  const [filter, setFilter] = useState<StatusFilter>("ALL");
  const [query, setQuery] = useState("");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [actualAmounts, setActualAmounts] = useState<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    for (const d of initial) {
      map[d.id] = (d.requestedCents / 100).toFixed(2);
    }
    return map;
  });
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const stats = useMemo(() => {
    let pendingCount = 0;
    let pendingCents = 0;
    let creditedCount = 0;
    let creditedCents = 0;
    let rejectedCount = 0;
    for (const d of deposits) {
      if (d.status === "PENDING") {
        pendingCount += 1;
        pendingCents += d.requestedCents;
      } else if (d.status === "CREDITED") {
        creditedCount += 1;
        creditedCents += d.creditedCents ?? 0;
      } else if (d.status === "REJECTED") {
        rejectedCount += 1;
      }
    }
    return { pendingCount, pendingCents, creditedCount, creditedCents, rejectedCount, total: deposits.length };
  }, [deposits]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return deposits.filter((d) => {
      if (filter !== "ALL" && d.status !== filter) return false;
      if (!q) return true;
      const hay = [
        d.userName,
        d.userEmail,
        d.tokenSymbol,
        d.networkName,
        d.destination,
        d.txHash,
        d.fromAddress,
        d.note,
        d.adminNote,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [deposits, filter, query]);

  function handleCopy(id: string, text: string) {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedKey(id);
      pushAdminToast("Copied to clipboard.", "normal");
      setTimeout(() => {
        setCopiedKey((current) => (current === id ? null : current));
      }, 1800);
    });
  }

  async function verify(dep: BalanceDepositRow) {
    const raw = actualAmounts[dep.id] ?? "";
    const parsed = Number(raw);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      pushAdminToast("Enter the actual USD amount received (greater than $0).", "error");
      return;
    }
    setBusyId(dep.id);
    try {
      const res = await fetch("/api/admin/deposits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          depositId: dep.id,
          action: "verify",
          actualReceivedUsd: parsed,
          adminNote: notes[dep.id] || "",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        pushAdminToast(data.error || "Could not verify deposit.", "error");
        return;
      }
      const creditedCents = Math.round(parsed * 100);
      setDeposits((prev) =>
        prev.map((row) =>
          row.id === dep.id
            ? {
                ...row,
                status: "CREDITED",
                creditedCents,
                adminNote: notes[dep.id] || null,
                reviewedAt: new Date().toISOString(),
              }
            : row,
        ),
      );
      pushAdminToast(
        `Credited ${formatUsd(creditedCents)} to ${dep.userName || dep.userEmail || "collector"}'s account.`,
        "normal",
      );
    } catch {
      pushAdminToast("Could not verify deposit.", "error");
    } finally {
      setBusyId(null);
    }
  }

  async function reject(dep: BalanceDepositRow) {
    if (!window.confirm("Reject this deposit? No funds will be credited to the user's account.")) return;
    setBusyId(dep.id);
    try {
      const res = await fetch("/api/admin/deposits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          depositId: dep.id,
          action: "reject",
          adminNote: notes[dep.id] || "",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        pushAdminToast(data.error || "Could not reject deposit.", "error");
        return;
      }
      setDeposits((prev) =>
        prev.map((row) =>
          row.id === dep.id
            ? { ...row, status: "REJECTED", adminNote: notes[dep.id] || null, reviewedAt: new Date().toISOString() }
            : row,
        ),
      );
      pushAdminToast("Deposit rejected.", "normal");
    } catch {
      pushAdminToast("Could not reject deposit.", "error");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Summary KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-lg border border-line bg-white px-5 py-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-stone">Pending Verification</p>
          <p className="mt-1.5 font-serif text-2xl font-medium text-ink">{stats.pendingCount}</p>
          <p className="mt-0.5 text-xs text-stone">{formatUsd(stats.pendingCents)} reported</p>
        </div>
        <div className="rounded-lg border border-line bg-white px-5 py-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-stone">Total Credited</p>
          <p className="mt-1.5 font-serif text-2xl font-medium text-teal">{formatUsd(stats.creditedCents)}</p>
          <p className="mt-0.5 text-xs text-stone">
            {stats.creditedCount} verified {stats.creditedCount === 1 ? "deposit" : "deposits"}
          </p>
        </div>
        <div className="rounded-lg border border-line bg-white px-5 py-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-stone">Rejected</p>
          <p className="mt-1.5 font-serif text-2xl font-medium text-ink">{stats.rejectedCount}</p>
          <p className="mt-0.5 text-xs text-stone">No balance credited</p>
        </div>
        <div className="rounded-lg border border-line bg-white px-5 py-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-stone">All Requests</p>
          <p className="mt-1.5 font-serif text-2xl font-medium text-ink">{stats.total}</p>
          <p className="mt-0.5 text-xs text-stone">Crypto wallet deposits</p>
        </div>
      </div>

      {/* Main Deposits List */}
      <Panel
        title="Account Balance Deposits"
        action={
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { key: "ALL", label: `All (${stats.total})` },
                { key: "PENDING", label: `Pending (${stats.pendingCount})` },
                { key: "CREDITED", label: `Credited (${stats.creditedCount})` },
                { key: "REJECTED", label: `Rejected (${stats.rejectedCount})` },
              ] as const
            ).map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setFilter(item.key)}
                className={`rounded-md px-3 py-1 text-xs font-medium transition ${
                  filter === item.key
                    ? "bg-teal text-white"
                    : "border border-line bg-white text-stone hover:border-teal hover:text-ink"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        }
        padded={false}
      >
        {/* Search Bar */}
        <div className="border-b border-line bg-ivory/40 px-5 py-3">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by collector, email, coin, network, tx hash, or address…"
            className="w-full rounded-md border border-line bg-white px-3.5 py-2 text-sm text-ink outline-none placeholder:text-stone/70 focus:border-teal"
          />
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            title={deposits.length === 0 ? "No deposits yet" : "No matching deposits"}
            text={
              deposits.length === 0
                ? "When collectors send cryptocurrency to fund their account balance, their deposits appear here immediately for verification."
                : "Try adjusting your status filter or search query."
            }
          />
        ) : (
          <ul className="divide-y divide-line">
            {filtered.map((dep) => {
              const tone =
                dep.status === "CREDITED" ? "success" : dep.status === "REJECTED" ? "danger" : "attention";
              const busy = busyId === dep.id;
              const coinIcon = guessCryptoIcon(dep.tokenSymbol, dep.networkName, "");
              const feeDiffCents =
                dep.creditedCents != null && dep.creditedCents < dep.requestedCents
                  ? dep.requestedCents - dep.creditedCents
                  : 0;

              return (
                <li key={dep.id} className="space-y-4 px-5 py-5 text-sm transition hover:bg-ivory/30">
                  {/* Top Header Row */}
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex min-w-0 items-center gap-3.5">
                      <CryptoIcon coin={coinIcon} className="h-10 w-10 shrink-0" />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-ink">
                            {dep.userName || dep.userEmail || dep.userId}
                          </span>
                          <span className="rounded bg-[#E9EDE6] px-2 py-0.5 text-[11px] font-semibold text-teal">
                            {dep.tokenSymbol}
                          </span>
                          <span className="text-xs text-stone">{dep.networkName}</span>
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-stone">
                          {dep.userEmail && <span>{dep.userEmail}</span>}
                          <span>·</span>
                          <span>{formatWhen(dep.createdAt, true)}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <Pill tone={tone}>{dep.status}</Pill>
                    </div>
                  </div>

                  {/* Financial Metrics Row */}
                  <div className="grid gap-3 rounded-lg border border-line/80 bg-ivory/50 p-3.5 sm:grid-cols-3">
                    <div>
                      <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-stone">
                        User Reported
                      </p>
                      <p className="mt-1 font-serif text-lg font-medium text-ink">
                        {formatUsd(dep.requestedCents)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-stone">
                        Actual Credited
                      </p>
                      <p className="mt-1 font-serif text-lg font-medium text-teal">
                        {dep.creditedCents != null
                          ? formatUsd(dep.creditedCents)
                          : dep.status === "REJECTED"
                            ? "—"
                            : "Awaiting review"}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-stone">
                        Fee / Variance
                      </p>
                      <p className="mt-1 text-sm font-medium text-stone">
                        {feeDiffCents > 0
                          ? `−${formatUsd(feeDiffCents)} network fee`
                          : dep.status === "CREDITED"
                            ? "No deduction"
                            : "—"}
                      </p>
                    </div>
                  </div>

                  {/* Copyable Blockchain Hashes & Addresses */}
                  <div className="space-y-2">
                    {dep.txHash && (
                      <CopyableHashRow
                        label="Tx Hash"
                        value={dep.txHash}
                        copiedKey={copiedKey}
                        copyId={`${dep.id}:tx`}
                        onCopy={handleCopy}
                      />
                    )}
                    <CopyableHashRow
                      label="To Wallet"
                      value={dep.destination}
                      copiedKey={copiedKey}
                      copyId={`${dep.id}:to`}
                      onCopy={handleCopy}
                    />
                    {dep.fromAddress && (
                      <CopyableHashRow
                        label="From Wallet"
                        value={dep.fromAddress}
                        copiedKey={copiedKey}
                        copyId={`${dep.id}:from`}
                        onCopy={handleCopy}
                      />
                    )}
                  </div>

                  {/* Notes */}
                  {(dep.note || dep.adminNote) && (
                    <div className="space-y-1 rounded-md border border-line/70 bg-white px-3.5 py-2.5 text-xs text-stone">
                      {dep.note && (
                        <p>
                          <strong className="font-medium text-ink">Collector note:</strong> {dep.note}
                        </p>
                      )}
                      {dep.adminNote && (
                        <p>
                          <strong className="font-medium text-ink">Studio note:</strong> {dep.adminNote}
                        </p>
                      )}
                    </div>
                  )}

                  {/* Admin Verification Action Bar */}
                  {dep.status === "PENDING" && (
                    <div className="flex flex-wrap items-end gap-3 rounded-lg border border-teal/20 bg-[#FAF7F3] p-4">
                      <label className="grid gap-1 text-xs font-medium text-stone">
                        Actual USD received (after fees)
                        <input
                          type="number"
                          min={0.01}
                          step={0.01}
                          value={actualAmounts[dep.id] ?? ""}
                          onChange={(e) => setActualAmounts((prev) => ({ ...prev, [dep.id]: e.target.value }))}
                          className="w-44 rounded-md border border-line bg-white px-3 py-2 text-sm text-ink outline-none focus:border-teal"
                        />
                      </label>
                      <label className="grid min-w-[200px] flex-1 gap-1 text-xs font-medium text-stone">
                        Studio note (optional)
                        <input
                          type="text"
                          value={notes[dep.id] ?? ""}
                          onChange={(e) => setNotes((prev) => ({ ...prev, [dep.id]: e.target.value }))}
                          placeholder="e.g. Net amount received after network fee"
                          className="rounded-md border border-line bg-white px-3 py-2 text-sm text-ink outline-none focus:border-teal"
                        />
                      </label>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => verify(dep)}
                          className={btnPrimary}
                        >
                          {busy ? "Crediting…" : "Verify & Credit"}
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => reject(dep)}
                          className={btnSecondary}
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
    </div>
  );
}
