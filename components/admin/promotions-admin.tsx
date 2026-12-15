"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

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

export function PromotionsAdmin({
  initialPromotions,
  settings,
}: {
  initialPromotions: PromoRow[];
  settings: { businessTimezone: string; maxCombinedDiscountPct: number };
}) {
  const router = useRouter();
  const [rows, setRows] = useState(initialPromotions);
  const [selected, setSelected] = useState<PromoRow | null>(initialPromotions[0] || null);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState("");
  const [message, setMessage] = useState("");

  async function post(body: Record<string, unknown>) {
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
      setMessage("Saved.");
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
      if (selected?.id === id) setSelected({ ...selected, status: "ACTIVE" });
    }
  }

  async function pause(id: string) {
    const json = await post({ action: "pause", id });
    if (json?.promotion) {
      setRows((prev) => prev.map((r) => (r.id === id ? { ...r, status: "PAUSED" } : r)));
      if (selected?.id === id) setSelected({ ...selected, status: "PAUSED" });
    }
  }

  async function saveSelected() {
    if (!selected) return;
    await post({
      action: "update",
      id: selected.id,
      name: selected.name,
      customerTitle: selected.customerTitle,
      customerDescription: selected.customerDescription,
      discountValue: selected.discountValue,
      showAnnouncement: selected.showAnnouncement,
      showHomepage: selected.showHomepage,
      announcementMessage: selected.announcementMessage,
      startAt: selected.startAt,
      endAt: selected.endAt,
    });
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
      forcePromotionIds: selected ? [selected.id] : [],
    });
    if (json?.evaluation) {
      setPreview(
        JSON.stringify(
          {
            original: json.evaluation.originalSubtotalCents,
            after: json.evaluation.subtotalAfterDiscountCents,
            shipping: json.evaluation.finalShippingCents,
            savings: json.evaluation.totalSavingsCents,
            applied: json.evaluation.appliedDiscounts,
            benefits: json.evaluation.appliedBenefits,
          },
          null,
          2,
        ),
      );
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
      <div className="overflow-hidden rounded-2xl border border-[#DEDAD4] bg-[#FAF7F3]">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#DEDAD4] text-[11px] uppercase tracking-[0.12em] text-[#62645F]">
            <tr>
              <th className="px-4 py-3 font-medium">Campaign</th>
              <th className="px-4 py-3 font-medium">Type</th>
              <th className="px-4 py-3 font-medium">Benefit</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Redemptions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={row.id}
                className={`cursor-pointer border-b border-[#DEDAD4]/60 ${selected?.id === row.id ? "bg-[#E9EDE6]/60" : ""}`}
                onClick={() => setSelected(row)}
              >
                <td className="px-4 py-4 font-medium text-[#171917]">{row.name}</td>
                <td className="px-4 py-4 text-[#62645F]">{row.promotionType}</td>
                <td className="px-4 py-4">
                  {row.discountType === "PERCENT" ? `${row.discountValue}%` : row.discountType}
                </td>
                <td className="px-4 py-4">
                  <span className="rounded-sm bg-white px-2 py-1 text-[11px] font-semibold uppercase tracking-wide">
                    {row.status}
                  </span>
                </td>
                <td className="px-4 py-4 tabular-nums">{row.redemptions}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="space-y-4 rounded-2xl border border-[#DEDAD4] bg-[#FAF7F3] p-5">
        <p className="text-[11px] uppercase tracking-[0.14em] text-[#62645F]">
          Editor · timezone {settings.businessTimezone} · max combined {settings.maxCombinedDiscountPct}%
        </p>
        {selected ? (
          <>
            <label className="block text-sm">
              Name
              <input
                className="mt-1 w-full rounded-md border border-[#DEDAD4] bg-white px-3 py-2"
                value={selected.name}
                onChange={(e) => setSelected({ ...selected, name: e.target.value })}
              />
            </label>
            <label className="block text-sm">
              Customer title
              <input
                className="mt-1 w-full rounded-md border border-[#DEDAD4] bg-white px-3 py-2"
                value={selected.customerTitle}
                onChange={(e) => setSelected({ ...selected, customerTitle: e.target.value })}
              />
            </label>
            <label className="block text-sm">
              Discount %
              <input
                type="number"
                className="mt-1 w-full rounded-md border border-[#DEDAD4] bg-white px-3 py-2"
                value={selected.discountValue}
                onChange={(e) => setSelected({ ...selected, discountValue: Number(e.target.value) })}
              />
            </label>
            <label className="block text-sm">
              Announcement message
              <input
                className="mt-1 w-full rounded-md border border-[#DEDAD4] bg-white px-3 py-2"
                value={selected.announcementMessage}
                onChange={(e) => setSelected({ ...selected, announcementMessage: e.target.value })}
              />
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={selected.showAnnouncement}
                onChange={(e) => setSelected({ ...selected, showAnnouncement: e.target.checked })}
              />
              Show announcement bar
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={selected.showHomepage}
                onChange={(e) => setSelected({ ...selected, showHomepage: e.target.checked })}
              />
              Show on homepage
            </label>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="cm-btn cm-btn--primary" disabled={busy} onClick={saveSelected}>
                Save draft fields
              </button>
              <button type="button" className="cm-btn cm-btn--ghost" disabled={busy} onClick={() => publish(selected.id)}>
                Publish
              </button>
              <button type="button" className="cm-btn cm-btn--ghost" disabled={busy} onClick={() => pause(selected.id)}>
                Pause
              </button>
              <button type="button" className="cm-btn cm-btn--ghost" disabled={busy} onClick={runPreview}>
                Preview calculator
              </button>
            </div>
            {message ? <p className="text-sm text-[#103F38]">{message}</p> : null}
            {preview ? (
              <pre className="max-h-64 overflow-auto rounded-md bg-[#171917] p-3 text-xs text-[#E9EDE6]">{preview}</pre>
            ) : null}
          </>
        ) : (
          <p className="text-sm text-[#62645F]">Select a campaign.</p>
        )}
      </div>
    </div>
  );
}
