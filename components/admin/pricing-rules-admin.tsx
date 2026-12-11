"use client";

import { useMemo, useState } from "react";
import {
  calculateCommissionEstimate,
  type ArtworkTypeKey,
  type CommissionPricingRules,
  type ScaleTier,
} from "@/lib/commission-pricing";
import { EmptyState, Panel, Pill, btnPrimary } from "@/components/admin/ui";
import { pushAdminToast } from "@/components/admin/admin-alerts";

export type AdminWizardOption = {
  id: string;
  groupKey: string;
  groupLabel: string;
  label: string;
  active: boolean;
  sortOrder: number;
};

const TYPES: { key: ArtworkTypeKey; label: string }[] = [
  { key: "framed_portrait", label: "Framed portrait" },
  { key: "glass_sculpture", label: "Glass sculpture" },
  { key: "glass_panel", label: "Glass panel" },
  { key: "special_project", label: "Installation or special project" },
];

const SCALES: { key: ScaleTier; label: string }[] = [
  { key: "within_50", label: "Within 50 cm" },
  { key: "within_100", label: "Within 100 cm" },
  { key: "within_150", label: "Within 150 cm" },
  { key: "larger", label: "Larger than 150 cm" },
];

const GROUP_PRESETS = [
  { key: "artworkType", label: "Artwork" },
  { key: "scale", label: "Scale" },
  { key: "orientation", label: "Orientation" },
  { key: "glass", label: "Glass" },
  { key: "frame", label: "Framing" },
  { key: "presentation", label: "Presentation" },
];

const numInput =
  "w-28 rounded-sm border border-line bg-white px-2.5 py-1.5 text-sm text-ink outline-none focus:border-teal";

function fmtUsd(cents: number) {
  return `$${Math.round(cents / 100).toLocaleString("en-US")}`;
}

export function PricingRulesAdmin({
  initial,
  initialOptions,
  initialTab = "pricing",
}: {
  initial: CommissionPricingRules;
  initialOptions: AdminWizardOption[];
  initialTab?: "pricing" | "options";
}) {
  const [tab, setTab] = useState<"pricing" | "options">(initialTab);
  const [rules, setRules] = useState<CommissionPricingRules>(initial);
  const [saving, setSaving] = useState(false);

  // Live preview state
  const [previewType, setPreviewType] = useState("Framed portrait");
  const [previewScale, setPreviewScale] = useState("Within 100 cm");
  const [previewGlass, setPreviewGlass] = useState("Turquoise glass");
  const [previewFrame, setPreviewFrame] = useState("Black frame");
  const [previewPresentation, setPreviewPresentation] = useState("Standard wall mounting");

  const previewEstimate = useMemo(
    () =>
      calculateCommissionEstimate(
        {
          artworkType: previewType,
          scale: previewScale,
          orientation: "Vertical",
          glass: previewGlass,
          frame: previewFrame,
          presentation: previewPresentation,
        },
        { ...rules, status: "PUBLISHED" },
      ),
    [previewType, previewScale, previewGlass, previewFrame, previewPresentation, rules],
  );

  // Wizard options state
  const [options, setOptions] = useState<AdminWizardOption[]>(initialOptions);
  const [busyOptionId, setBusyOptionId] = useState<string | null>(null);
  const [addingOption, setAddingOption] = useState(false);
  const [newGroupKey, setNewGroupKey] = useState(GROUP_PRESETS[0].key);
  const [newLabel, setNewLabel] = useState("");
  const [newSortOrder, setNewSortOrder] = useState("0");

  const groupedOptions = useMemo(() => {
    const map = new Map<string, { groupLabel: string; items: AdminWizardOption[] }>();
    for (const opt of options) {
      const existing = map.get(opt.groupKey);
      if (existing) {
        existing.items.push(opt);
      } else {
        map.set(opt.groupKey, { groupLabel: opt.groupLabel, items: [opt] });
      }
    }
    return [...map.entries()];
  }, [options]);

  function updateBase(
    typeKey: ArtworkTypeKey,
    scaleKey: ScaleTier,
    field: "minCents" | "maxCents" | "customQuote",
    value: number | boolean,
  ) {
    setRules((prev) => ({
      ...prev,
      baseMatrix: {
        ...prev.baseMatrix,
        [typeKey]: {
          ...prev.baseMatrix[typeKey],
          [scaleKey]: {
            ...prev.baseMatrix[typeKey][scaleKey],
            [field]: value,
          },
        },
      },
    }));
  }

  function updateScaleRange(
    group: "framing" | "presentation",
    scaleKey: ScaleTier,
    field: "minCents" | "maxCents" | "customQuote",
    value: number | boolean,
  ) {
    setRules((prev) => {
      if (group === "framing") {
        return {
          ...prev,
          framing: {
            ...prev.framing,
            black: {
              ...prev.framing.black,
              [scaleKey]: { ...prev.framing.black[scaleKey], [field]: value },
            },
          },
        };
      }
      return {
        ...prev,
        presentation: {
          ...prev.presentation,
          plinth: {
            ...prev.presentation.plinth,
            [scaleKey]: { ...prev.presentation.plinth[scaleKey], [field]: value },
          },
        },
      };
    });
  }

  async function save(status: "DRAFT" | "PUBLISHED") {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/pricing", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...rules, status }),
      });
      const data = await res.json();
      if (!res.ok) {
        pushAdminToast(data.error || "Could not save pricing rules.", "error");
        return;
      }
      setRules(data);
      pushAdminToast(
        status === "PUBLISHED" ? `Pricing rules v${data.version} published.` : `Pricing draft v${data.version} saved.`,
        "normal",
      );
    } catch {
      pushAdminToast("Could not save pricing rules.", "error");
    } finally {
      setSaving(false);
    }
  }

  async function toggleOption(opt: AdminWizardOption) {
    setBusyOptionId(opt.id);
    try {
      const res = await fetch("/api/admin/options", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: opt.id, active: !opt.active }),
      });
      const data = await res.json();
      if (!res.ok) {
        pushAdminToast(data.error || "Could not update option.", "error");
        return;
      }
      setOptions((prev) => prev.map((o) => (o.id === opt.id ? { ...o, active: !opt.active } : o)));
      pushAdminToast(`${opt.label} ${!opt.active ? "shown" : "hidden"} in wizard.`, "normal");
    } catch {
      pushAdminToast("Could not update option.", "error");
    } finally {
      setBusyOptionId(null);
    }
  }

  async function deleteOption(opt: AdminWizardOption) {
    if (!window.confirm(`Delete "${opt.label}" from ${opt.groupLabel}?`)) return;
    setBusyOptionId(opt.id);
    try {
      const res = await fetch(`/api/admin/options?id=${encodeURIComponent(opt.id)}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        pushAdminToast(data.error || "Could not delete option.", "error");
        return;
      }
      setOptions((prev) => prev.filter((o) => o.id !== opt.id));
      pushAdminToast(`Deleted "${opt.label}".`, "normal");
    } catch {
      pushAdminToast("Could not delete option.", "error");
    } finally {
      setBusyOptionId(null);
    }
  }

  async function addOption(e: React.FormEvent) {
    e.preventDefault();
    if (!newLabel.trim()) return;
    setAddingOption(true);
    try {
      const preset = GROUP_PRESETS.find((g) => g.key === newGroupKey) || GROUP_PRESETS[0];
      const res = await fetch("/api/admin/options", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          groupKey: preset.key,
          groupLabel: preset.label,
          label: newLabel.trim(),
          sortOrder: Number(newSortOrder) || 0,
          active: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        pushAdminToast(data.error || "Could not add option.", "error");
        return;
      }
      setOptions((prev) => [...prev, data.option]);
      setNewLabel("");
      setNewSortOrder("0");
      pushAdminToast(`Added "${data.option.label}" to ${preset.label}.`, "normal");
    } catch {
      pushAdminToast("Could not add option.", "error");
    } finally {
      setAddingOption(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Unified Tab Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-3">
        <div className="inline-flex rounded-sm border border-line bg-white p-1" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "pricing"}
            onClick={() => setTab("pricing")}
            className={`rounded-sm px-4 py-1.5 text-sm font-medium transition ${
              tab === "pricing" ? "bg-teal text-white" : "text-stone hover:text-ink"
            }`}
          >
            Pricing Rules
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "options"}
            onClick={() => setTab("options")}
            className={`rounded-sm px-4 py-1.5 text-sm font-medium transition ${
              tab === "options" ? "bg-teal text-white" : "text-stone hover:text-ink"
            }`}
          >
            Wizard Options ({options.length})
          </button>
        </div>

        {tab === "pricing" && (
          <div className="flex flex-wrap items-center gap-3">
            <Pill tone={rules.status === "PUBLISHED" ? "success" : "muted"}>
              v{rules.version} · {rules.status}
            </Pill>
            <button
              type="button"
              disabled={saving}
              onClick={() => save("DRAFT")}
              className="rounded-sm border border-line bg-white px-4 py-2 text-sm font-medium text-ink transition hover:border-ink disabled:opacity-50"
            >
              Save draft
            </button>
            <button type="button" disabled={saving} onClick={() => save("PUBLISHED")} className={btnPrimary}>
              {saving ? "Saving…" : "Publish rules"}
            </button>
          </div>
        )}
      </div>

      {tab === "pricing" ? (
        <div className="space-y-6">
          {/* Live Calculation Preview */}
          <Panel>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-serif text-xl tracking-tight text-ink">Live Calculation Preview</h2>
                <p className="text-xs text-stone">Test how your current edits calculate an estimate before publishing.</p>
              </div>
              <div className="text-right">
                <p className="text-[11px] font-medium uppercase tracking-wider text-stone">Estimated Range</p>
                <p className="font-serif text-2xl text-teal">
                  {previewEstimate.estimatedMinCents != null && previewEstimate.estimatedMaxCents != null
                    ? `${fmtUsd(previewEstimate.estimatedMinCents)}–${fmtUsd(previewEstimate.estimatedMaxCents)} USD`
                    : "Custom quotation"}
                </p>
              </div>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <select
                value={previewType}
                onChange={(e) => setPreviewType(e.target.value)}
                className="rounded-sm border border-line bg-white px-2.5 py-2 text-sm text-ink"
                aria-label="Preview artwork type"
              >
                {TYPES.map((t) => (
                  <option key={t.key} value={t.label}>
                    {t.label}
                  </option>
                ))}
              </select>
              <select
                value={previewScale}
                onChange={(e) => setPreviewScale(e.target.value)}
                className="rounded-sm border border-line bg-white px-2.5 py-2 text-sm text-ink"
                aria-label="Preview scale"
              >
                {SCALES.map((s) => (
                  <option key={s.key} value={s.label}>
                    {s.label}
                  </option>
                ))}
              </select>
              <select
                value={previewGlass}
                onChange={(e) => setPreviewGlass(e.target.value)}
                className="rounded-sm border border-line bg-white px-2.5 py-2 text-sm text-ink"
                aria-label="Preview glass"
              >
                <option value="Clear glass">Clear glass</option>
                <option value="Turquoise glass">Turquoise glass</option>
                <option value="Studio selection">Studio selection</option>
              </select>
              <select
                value={previewFrame}
                onChange={(e) => setPreviewFrame(e.target.value)}
                className="rounded-sm border border-line bg-white px-2.5 py-2 text-sm text-ink"
                aria-label="Preview framing"
              >
                <option value="Black frame">Black frame</option>
                <option value="No frame">No frame</option>
                <option value="Studio recommendation">Studio recommendation</option>
              </select>
              <select
                value={previewPresentation}
                onChange={(e) => setPreviewPresentation(e.target.value)}
                className="rounded-sm border border-line bg-white px-2.5 py-2 text-sm text-ink"
                aria-label="Preview presentation"
              >
                <option value="Standard wall mounting">Standard wall mounting</option>
                <option value="Plinth">Plinth</option>
                <option value="Site specific">Site specific</option>
              </select>
            </div>
          </Panel>

          {/* Base Pricing Matrix */}
          <Panel>
            <h2 className="font-serif text-2xl tracking-tight">Base Pricing Matrix (USD)</h2>
            <p className="mt-1 text-sm text-stone">
              Unframed artwork base price ranges by artwork type and longest dimension. Outward display rounding: $100.
            </p>
            <div className="mt-5 space-y-6">
              {TYPES.map((t) => (
                <div key={t.key} className="space-y-2 border-t border-line pt-4 first:border-t-0 first:pt-0">
                  <h3 className="text-sm font-semibold text-ink">{t.label}</h3>
                  <div className="grid gap-3 md:grid-cols-2">
                    {SCALES.map((s) => {
                      const entry = rules.baseMatrix[t.key][s.key];
                      return (
                        <div
                          key={s.key}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-sm border border-line bg-ivory/60 px-3 py-2.5 text-sm"
                        >
                          <span className="font-medium text-ink">{s.label}</span>
                          <div className="flex items-center gap-2">
                            <label className="inline-flex items-center gap-1.5 text-xs text-stone">
                              <input
                                type="checkbox"
                                checked={Boolean(entry.customQuote)}
                                onChange={(e) => updateBase(t.key, s.key, "customQuote", e.target.checked)}
                              />
                              Custom quote
                            </label>
                            {!entry.customQuote && (
                              <>
                                <input
                                  type="number"
                                  min={0}
                                  step={100}
                                  value={Math.round(entry.minCents / 100)}
                                  onChange={(e) =>
                                    updateBase(t.key, s.key, "minCents", Math.max(0, Number(e.target.value) * 100))
                                  }
                                  className={numInput}
                                  aria-label={`${t.label} ${s.label} minimum USD`}
                                />
                                <span className="text-stone">–</span>
                                <input
                                  type="number"
                                  min={0}
                                  step={100}
                                  value={Math.round(entry.maxCents / 100)}
                                  onChange={(e) =>
                                    updateBase(t.key, s.key, "maxCents", Math.max(0, Number(e.target.value) * 100))
                                  }
                                  className={numInput}
                                  aria-label={`${t.label} ${s.label} maximum USD`}
                                />
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </Panel>

          {/* Glass Adjustments */}
          <Panel>
            <h2 className="font-serif text-2xl tracking-tight">Glass Material Adjustments (%)</h2>
            <div className="mt-4 flex flex-wrap items-center gap-4 text-sm">
              <span className="font-medium text-ink">Turquoise glass surcharge:</span>
              <input
                type="number"
                min={0}
                max={100}
                value={rules.glass.turquoise.minPct}
                onChange={(e) =>
                  setRules((prev) => ({
                    ...prev,
                    glass: {
                      ...prev.glass,
                      turquoise: { ...prev.glass.turquoise, minPct: Math.max(0, Number(e.target.value)) },
                    },
                  }))
                }
                className={numInput}
              />
              <span className="text-stone">% to</span>
              <input
                type="number"
                min={0}
                max={100}
                value={rules.glass.turquoise.maxPct}
                onChange={(e) =>
                  setRules((prev) => ({
                    ...prev,
                    glass: {
                      ...prev.glass,
                      turquoise: { ...prev.glass.turquoise, maxPct: Math.max(0, Number(e.target.value)) },
                    },
                  }))
                }
                className={numInput}
              />
              <span className="text-stone">% of base price (Clear glass: Included · Studio selection: To be confirmed)</span>
            </div>
          </Panel>

          {/* Framing & Presentation */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Panel>
              <h2 className="font-serif text-2xl tracking-tight">Black Frame Adjustments (USD)</h2>
              <div className="mt-4 space-y-2.5">
                {SCALES.map((s) => {
                  const entry = rules.framing.black[s.key];
                  return (
                    <div
                      key={s.key}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-sm border border-line bg-ivory/60 px-3 py-2 text-sm"
                    >
                      <span>{s.label}</span>
                      <div className="flex items-center gap-2">
                        <label className="inline-flex items-center gap-1 text-xs text-stone">
                          <input
                            type="checkbox"
                            checked={Boolean(entry.customQuote)}
                            onChange={(e) => updateScaleRange("framing", s.key, "customQuote", e.target.checked)}
                          />
                          Custom
                        </label>
                        {!entry.customQuote && (
                          <>
                            <input
                              type="number"
                              min={0}
                              step={50}
                              value={Math.round(entry.minCents / 100)}
                              onChange={(e) =>
                                updateScaleRange("framing", s.key, "minCents", Math.max(0, Number(e.target.value) * 100))
                              }
                              className={numInput}
                            />
                            <span className="text-stone">–</span>
                            <input
                              type="number"
                              min={0}
                              step={50}
                              value={Math.round(entry.maxCents / 100)}
                              onChange={(e) =>
                                updateScaleRange("framing", s.key, "maxCents", Math.max(0, Number(e.target.value) * 100))
                              }
                              className={numInput}
                            />
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </Panel>

            <Panel>
              <h2 className="font-serif text-2xl tracking-tight">Plinth Presentation Adjustments (USD)</h2>
              <div className="mt-4 space-y-2.5">
                {SCALES.map((s) => {
                  const entry = rules.presentation.plinth[s.key];
                  return (
                    <div
                      key={s.key}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-sm border border-line bg-ivory/60 px-3 py-2 text-sm"
                    >
                      <span>{s.label}</span>
                      <div className="flex items-center gap-2">
                        <label className="inline-flex items-center gap-1 text-xs text-stone">
                          <input
                            type="checkbox"
                            checked={Boolean(entry.customQuote)}
                            onChange={(e) => updateScaleRange("presentation", s.key, "customQuote", e.target.checked)}
                          />
                          Custom
                        </label>
                        {!entry.customQuote && (
                          <>
                            <input
                              type="number"
                              min={0}
                              step={50}
                              value={Math.round(entry.minCents / 100)}
                              onChange={(e) =>
                                updateScaleRange(
                                  "presentation",
                                  s.key,
                                  "minCents",
                                  Math.max(0, Number(e.target.value) * 100),
                                )
                              }
                              className={numInput}
                            />
                            <span className="text-stone">–</span>
                            <input
                              type="number"
                              min={0}
                              step={50}
                              value={Math.round(entry.maxCents / 100)}
                              onChange={(e) =>
                                updateScaleRange(
                                  "presentation",
                                  s.key,
                                  "maxCents",
                                  Math.max(0, Number(e.target.value) * 100),
                                )
                              }
                              className={numInput}
                            />
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </Panel>
          </div>
        </div>
      ) : (
        /* WIZARD OPTIONS TAB */
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,0.85fr)]">
          <Panel title="Wizard Choices by Group" padded={false}>
            {groupedOptions.length === 0 ? (
              <EmptyState title="No options yet" text="Add configuration choices to display in the commission wizard." />
            ) : (
              <div className="divide-y divide-line">
                {groupedOptions.map(([groupKey, group]) => (
                  <div key={groupKey} className="px-5 py-4">
                    <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-stone">
                      {group.groupLabel}
                    </p>
                    <ul className="space-y-2">
                      {group.items.map((opt) => (
                        <li
                          key={opt.id}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-sm border border-line/70 bg-ivory/40 px-3.5 py-2.5 text-sm"
                        >
                          <span className={opt.active ? "font-medium text-ink" : "text-stone line-through"}>
                            {opt.label}
                          </span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={busyOptionId === opt.id}
                              onClick={() => toggleOption(opt)}
                              className={`rounded-sm px-2.5 py-1 text-xs font-medium transition ${
                                opt.active
                                  ? "bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                                  : "bg-stone/10 text-stone hover:bg-stone/20"
                              }`}
                            >
                              {opt.active ? "Shown" : "Hidden"}
                            </button>
                            <button
                              type="button"
                              disabled={busyOptionId === opt.id}
                              onClick={() => deleteOption(opt)}
                              className="rounded-sm px-2 py-1 text-xs text-stone transition hover:bg-rose-50 hover:text-rose-700"
                            >
                              Delete
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </Panel>

          <Panel title="Add Wizard Option">
            <p className="mb-4 text-xs text-stone">
              Add a new choice to one of the six commission configuration groups. Pricing is controlled in the Pricing Rules tab.
            </p>
            <form onSubmit={addOption} className="grid gap-3">
              <label className="grid gap-1 text-xs font-medium text-stone">
                Configuration group
                <select
                  value={newGroupKey}
                  onChange={(e) => setNewGroupKey(e.target.value)}
                  className="field"
                >
                  {GROUP_PRESETS.map((g) => (
                    <option key={g.key} value={g.key}>
                      {g.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="grid gap-1 text-xs font-medium text-stone">
                Option label
                <input
                  className="field"
                  value={newLabel}
                  onChange={(e) => setNewLabel(e.target.value)}
                  placeholder="e.g. Smoked glass"
                  required
                />
              </label>

              <label className="grid gap-1 text-xs font-medium text-stone">
                Sort order
                <input
                  type="number"
                  className="field"
                  value={newSortOrder}
                  onChange={(e) => setNewSortOrder(e.target.value)}
                />
              </label>

              <button type="submit" disabled={addingOption} className={`${btnPrimary} justify-self-start`}>
                {addingOption ? "Adding…" : "Add option"}
              </button>
            </form>
          </Panel>
        </div>
      )}
    </div>
  );
}
