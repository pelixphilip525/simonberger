"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { formatUsd } from "@/lib/utils";
import {
  EmptyState,
  Panel,
  Pill,
  btnPrimary,
  btnSecondary,
  humanize,
  type Tone,
} from "@/components/admin/ui";

type PromoRow = {
  id: string;
  promotionType: string;
  name: string;
  slug: string;
  status: string;
  discountType: string;
  discountValue: number;
  startAt: string | null;
  endAt: string | null;
  showAnnouncement: boolean;
  showHomepage: boolean;
  customerTitle: string;
  customerDescription: string;
  announcementMessage: string;
  redemptions: number;
  productCount: number;
};

type PreviewResult = {
  original: number;
  after: number;
  shipping: number | null;
  savings: number;
  applied: Array<{ label?: string; savingsCents?: number }>;
  benefits: Array<{ label?: string }>;
};

function statusTone(status: string): Tone {
  if (status === "ACTIVE") return "success";
  if (status === "SCHEDULED") return "teal";
  if (status === "PAUSED") return "attention";
  if (status === "EXPIRED" || status === "ARCHIVED") return "danger";
  return "muted";
}

function benefitLabel(row: PromoRow) {
  if (row.discountType === "PERCENT") return `${row.discountValue}% off`;
  if (row.discountType === "FIXED") return formatUsd(row.discountValue);
  if (row.discountType === "NONE") return "Offer only";
  return humanize(row.discountType);
}

function zonedParts(date: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const read = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value || "00";
  return {
    year: read("year"),
    month: read("month"),
    day: read("day"),
    hour: read("hour"),
    minute: read("minute"),
    second: read("second"),
  };
}

function toDatetimeLocal(iso: string | null, timeZone: string) {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const parts = zonedParts(date, timeZone);
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
}

function fromDatetimeLocal(value: string, timeZone: string) {
  if (!value) return null;
  const utcGuess = new Date(`${value}:00Z`);
  if (Number.isNaN(utcGuess.getTime())) return null;
  const parts = zonedParts(utcGuess, timeZone);
  const asUtc = Date.UTC(
    Number(parts.year),
    Number(parts.month) - 1,
    Number(parts.day),
    Number(parts.hour),
    Number(parts.minute),
    Number(parts.second),
  );
  return new Date(utcGuess.getTime() - (asUtc - utcGuess.getTime())).toISOString();
}

export function PromotionsAdmin({
  initialPromotions,
  settings,
}: {
  initialPromotions: PromoRow[];
  settings: { businessTimezone: string; maxCombinedDiscountPct: number };
}) {
  const router = useRouter();
  const [rows, setRows] = useState(initialPromotions);
  const [selectedId, setSelectedId] = useState<string | null>(initialPromotions[0]?.id ?? null);
  const [draft, setDraft] = useState<PromoRow | null>(initialPromotions[0] || null);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<PreviewResult | null>(null);
  const [message, setMessage] = useState("");

  const selected = useMemo(
    () => rows.find((row) => row.id === selectedId) ?? null,
    [rows, selectedId],
  );

  function selectRow(row: PromoRow) {
    setSelectedId(row.id);
    setDraft(row);
    setMessage("");
    setPreview(null);
  }

  async function post(body: Record<string, unknown>, successMessage = "Saved.") {
    setBusy(true);
    setMessage("");
    try {
      const res = await fetch("/api/admin/promotions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Request failed.");
      setMessage(successMessage);
      router.refresh();
      return json;
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Failed.");
      return null;
    } finally {
      setBusy(false);
    }
  }

  async function publish(id: string) {
    const json = await post({ action: "publish", id });
    if (json?.promotion) {
      setRows((prev) => prev.map((r) => (r.id === id ? { ...r, status: "ACTIVE" } : r)));
      setDraft((prev) => (prev?.id === id ? { ...prev, status: "ACTIVE" } : prev));
    }
  }

  async function pause(id: string) {
    const json = await post({ action: "pause", id });
    if (json?.promotion) {
      setRows((prev) => prev.map((r) => (r.id === id ? { ...r, status: "PAUSED" } : r)));
      setDraft((prev) => (prev?.id === id ? { ...prev, status: "PAUSED" } : prev));
    }
  }

  async function saveSelected() {
    if (!draft) return;
    const json = await post({
      action: "update",
      id: draft.id,
      name: draft.name,
      customerTitle: draft.customerTitle,
      customerDescription: draft.customerDescription,
      discountValue: draft.discountValue,
      showAnnouncement: draft.showAnnouncement,
      showHomepage: draft.showHomepage,
      announcementMessage: draft.announcementMessage,
      startAt: draft.startAt,
      endAt: draft.endAt,
    });
    if (json) {
      setRows((prev) => prev.map((r) => (r.id === draft.id ? { ...r, ...draft, status: r.status } : r)));
    }
  }

  async function runPreview() {
    const json = await post({
      action: "preview",
      hasPaidOrder: false,
      shippingCents: 50000,
      lines: [
        { productId: "preview-a", quantity: 1, unitPriceCents: 1000000 },
        { productId: "preview-b", quantity: 1, unitPriceCents: 1000000 },
        { productId: "preview-c", quantity: 1, unitPriceCents: 1000000 },
      ],
      forcePromotionIds: draft ? [draft.id] : [],
    }, "");
    if (json?.evaluation) {
      setPreview({
        original: json.evaluation.originalSubtotalCents,
        after: json.evaluation.subtotalAfterDiscountCents,
        shipping: json.evaluation.finalShippingCents,
        savings: json.evaluation.totalSavingsCents,
        applied: json.evaluation.appliedDiscounts || [],
        benefits: json.evaluation.appliedBenefits || [],
      });
    }
  }

  return (
    <div className="space-y-6">
      <Panel
        title="Campaigns"
        description={`${rows.length} ${rows.length === 1 ? "program" : "programs"} in the acquisition catalogue. Select a row to edit storefront copy.`}
        padded={false}
      >
        {rows.length === 0 ? (
          <EmptyState title="No campaigns yet" text="Seeded acquisition programs will appear here." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[44rem] text-left text-sm">
              <thead className="border-b border-line bg-sand/40 text-[11px] uppercase tracking-[0.14em] text-stone">
                <tr>
                  <th className="px-5 py-3 font-medium">Campaign</th>
                  <th className="px-4 py-3 font-medium">Type</th>
                  <th className="px-4 py-3 font-medium">Benefit</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 text-right font-medium">Redemptions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((row) => {
                  const active = row.id === selectedId;
                  return (
                    <tr
                      key={row.id}
                      className={`cursor-pointer transition ${active ? "bg-teal/5" : "hover:bg-ivory/70"}`}
                      onClick={() => selectRow(row)}
                    >
                      <td className="px-5 py-4 align-middle">
                        <button
                          type="button"
                          className="text-left"
                          onClick={() => selectRow(row)}
                          aria-current={active ? "true" : undefined}
                        >
                          <span className="block font-serif text-lg leading-snug text-ink">{row.name}</span>
                          <span className="mt-1 block text-xs text-stone">{row.slug}</span>
                        </button>
                      </td>
                      <td className="px-4 py-4 align-middle text-stone">{humanize(row.promotionType)}</td>
                      <td className="px-4 py-4 align-middle font-medium tabular-nums">{benefitLabel(row)}</td>
                      <td className="px-4 py-4 align-middle">
                        <Pill tone={statusTone(row.status)}>{humanize(row.status)}</Pill>
                      </td>
                      <td className="px-5 py-4 align-middle text-right">
                        <span className="block font-serif text-2xl tabular-nums leading-none text-ink">
                          {row.redemptions}
                        </span>
                        <span className="mt-1 block text-[11px] uppercase tracking-[0.12em] text-stone">Used</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Panel
        title={draft?.name || "Campaign editor"}
        description={`Timezone ${settings.businessTimezone} · combined discounts capped at ${settings.maxCombinedDiscountPct}%`}
        action={draft ? <Pill tone={statusTone(draft.status)}>{humanize(draft.status)}</Pill> : null}
      >
        {draft && selected ? (
          <div className="space-y-5">
            <div className="grid gap-4 md:grid-cols-2">
              <label className="block">
                <span className="label">Name</span>
                <input
                  className="field"
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                />
              </label>
              <label className="block">
                <span className="label">Customer title</span>
                <input
                  className="field"
                  value={draft.customerTitle}
                  onChange={(e) => setDraft({ ...draft, customerTitle: e.target.value })}
                />
              </label>
              <label className="block md:col-span-2">
                <span className="label">Customer description</span>
                <textarea
                  className="field min-h-[5.5rem]"
                  value={draft.customerDescription}
                  onChange={(e) => setDraft({ ...draft, customerDescription: e.target.value })}
                />
              </label>
              <label className="block">
                <span className="label">Discount %</span>
                <input
                  type="number"
                  className="field"
                  value={draft.discountValue}
                  onChange={(e) => setDraft({ ...draft, discountValue: Number(e.target.value) })}
                />
              </label>
              <label className="block">
                <span className="label">Current benefit</span>
                <p className="field bg-sand text-ink">{benefitLabel(draft)}</p>
              </label>
              <label className="block">
                <span className="label">Starts</span>
                <input
                  type="datetime-local"
                  className="field"
                    value={toDatetimeLocal(draft.startAt, settings.businessTimezone)}
                    onChange={(e) => setDraft({ ...draft, startAt: fromDatetimeLocal(e.target.value, settings.businessTimezone) })}
                />
              </label>
              <label className="block">
                <span className="label">Ends</span>
                <input
                  type="datetime-local"
                  className="field"
                    value={toDatetimeLocal(draft.endAt, settings.businessTimezone)}
                    onChange={(e) => setDraft({ ...draft, endAt: fromDatetimeLocal(e.target.value, settings.businessTimezone) })}
                />
              </label>
              <label className="block md:col-span-2">
                <span className="label">Announcement message</span>
                <input
                  className="field"
                  value={draft.announcementMessage}
                  onChange={(e) => setDraft({ ...draft, announcementMessage: e.target.value })}
                />
              </label>
            </div>

            <div className="grid gap-3 border border-line bg-ivory/60 p-4 text-sm">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={draft.showAnnouncement}
                  onChange={(e) => setDraft({ ...draft, showAnnouncement: e.target.checked })}
                />
                Show announcement bar
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={draft.showHomepage}
                  onChange={(e) => setDraft({ ...draft, showHomepage: e.target.checked })}
                />
                Show on homepage
              </label>
              <p className="text-xs text-stone">
                {draft.redemptions} {draft.redemptions === 1 ? "redemption" : "redemptions"} · {draft.productCount}{" "}
                {draft.productCount === 1 ? "linked work" : "linked works"}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button type="button" className={btnPrimary} disabled={busy} onClick={saveSelected}>
                Save draft fields
              </button>
              <button type="button" className={btnSecondary} disabled={busy} onClick={() => publish(draft.id)}>
                Publish
              </button>
              <button type="button" className={btnSecondary} disabled={busy} onClick={() => pause(draft.id)}>
                Pause
              </button>
              <button type="button" className={btnSecondary} disabled={busy} onClick={runPreview}>
                Preview calculator
              </button>
            </div>

            {message ? <p className="text-sm text-teal">{message}</p> : null}

            {preview ? (
              <div className="border border-line bg-ivory/50 p-4">
                <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-stone">Preview result</p>
                <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <dt className="text-stone">Original</dt>
                    <dd className="font-medium tabular-nums">{formatUsd(preview.original)}</dd>
                  </div>
                  <div>
                    <dt className="text-stone">After discount</dt>
                    <dd className="font-medium tabular-nums">{formatUsd(preview.after)}</dd>
                  </div>
                  <div>
                    <dt className="text-stone">Shipping</dt>
                    <dd className="font-medium tabular-nums">
                      {preview.shipping == null ? "Quoted" : formatUsd(preview.shipping)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-stone">Savings</dt>
                    <dd className="font-medium tabular-nums">{formatUsd(preview.savings)}</dd>
                  </div>
                </dl>
                {preview.applied.length > 0 ? (
                  <ul className="mt-3 space-y-1 text-sm text-stone">
                    {preview.applied.map((item, index) => (
                      <li key={`${item.label || "discount"}-${index}`}>
                        {item.label || "Discount"} · {formatUsd(item.savingsCents || 0)}
                      </li>
                    ))}
                  </ul>
                ) : null}
                {preview.benefits.length > 0 ? (
                  <ul className="mt-2 space-y-1 text-sm text-stone">
                    {preview.benefits.map((item, index) => (
                      <li key={`${item.label || "benefit"}-${index}`}>{item.label || "Benefit"}</li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : (
          <p className="text-sm text-stone">Select a campaign to edit its storefront copy and offer.</p>
        )}
      </Panel>
    </div>
  );
}
