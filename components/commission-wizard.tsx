"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/client";
import { Icon } from "@/components/icons";
import { useUi } from "@/components/providers";
import { PaymentPanel } from "@/components/payment-panel";
import { countries } from "@/lib/countries";
import { formatUsd } from "@/lib/utils";
import {
  DEFAULT_PRICING_RULES,
  calculateCommissionEstimate,
  formatMoneyRange,
  getOptionPriceHint,
  type CommissionPricingRules,
} from "@/lib/commission-pricing";
import { CommissionEstimatePanel } from "@/components/commission-estimate-panel";

export type Option = {
  id: string;
  groupKey: string;
  groupLabel: string;
  label: string;
  description: string;
  priceCents: number | null;
};

type Upload = { id: string; originalName: string; mime: string; size: number };

type Draft = {
  id: string;
  reference: string;
  description: string;
  instructions: string;
  configuration: Record<string, string>;
  contact: Record<string, string>;
  uploads: Upload[];
  payableCents: number | null;
  status: string;
  paymentStatus: string;
  updatedAt?: string;
};

function formatDraftSavedAt(value?: string) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(date);
}

type UserPrefill = { name: string; email: string; phone: string } | null;

type SavedAddress = {
  id: string;
  fullName: string;
  phone: string;
  line1: string;
  line2: string;
  city: string;
  region: string;
  postal: string;
  country: string;
};

const NEW_STEPS = [
  { num: "01", title: "Your Idea", sub: "Inspiration and references" },
  { num: "02", title: "Configuration", sub: "Define your artwork" },
  { num: "03", title: "Review", sub: "Review your commission brief" },
  { num: "04", title: "Your Details", sub: "Contact and delivery" },
  { num: "05", title: "Payment", sub: "Payment information & submission" },
  { num: "06", title: "Confirmation", sub: "Commission received" },
] as const;

/** Same six steps as a new commission, with copy that stresses adapting an existing work. */
const CUSTOMIZE_STEPS = [
  { num: "01", title: "Your Vision", sub: "How to tailor this existing work" },
  { num: "02", title: "Adaptations", sub: "What to change on this piece" },
  { num: "03", title: "Review", sub: "Review your customization brief" },
  { num: "04", title: "Your Details", sub: "Contact and delivery" },
  { num: "05", title: "Payment", sub: "Payment information & submission" },
  { num: "06", title: "Confirmation", sub: "Customization request received" },
] as const;

export type SourceWork = {
  id: string;
  slug: string;
  title: string;
  category: string;
  material: string | null;
  dimensions: string | null;
  priceCents: number | null;
  image: string | null;
};

const GROUP_ICONS: Record<string, string> = {
  artworkType: "frame",
  scale: "ruler",
  orientation: "image",
  glass: "layers",
  frame: "frame",
  presentation: "landmark",
};

function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.ceil(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const SOURCE_CONFIG_KEYS = new Set([
  "requestType",
  "sourceProductId",
  "sourceProductSlug",
  "sourceProductTitle",
]);

function draftHasProgress(d: Draft | null | undefined) {
  if (!d) return false;
  if (d.description?.trim()) return true;
  if (d.instructions?.trim()) return true;
  if (d.uploads?.length) return true;
  const config = d.configuration || {};
  if (Object.keys(config).some((key) => !SOURCE_CONFIG_KEYS.has(key) && config[key])) return true;
  const contact = d.contact || {};
  if (contact.line1?.trim() || contact.city?.trim() || contact.country?.trim()) return true;
  return false;
}

function emptyContact(prefill?: UserPrefill | null): Record<string, string> {
  return {
    name: prefill?.name || "",
    email: prefill?.email || "",
    phone: prefill?.phone || "",
    country: "",
    line1: "",
    line2: "",
    city: "",
    region: "",
    postal: "",
    notes: "",
  };
}

function sourceConfiguration(sourceWork: SourceWork | null | undefined) {
  if (!sourceWork) return {} as Record<string, string>;
  return {
    requestType: "CUSTOMIZATION",
    sourceProductId: sourceWork.id,
    sourceProductSlug: sourceWork.slug,
    sourceProductTitle: sourceWork.title,
  };
}

export function CommissionWizard({
  initial = null,
  availableDraft = null,
  draftCount = 0,
  options,
  chargeRateCard,
  userPrefill,
  savedAddresses = [],
  artworkImages = {},
  pricingRules = DEFAULT_PRICING_RULES,
  sourceWork = null,
}: {
  initial?: Draft | null;
  /** Existing DRAFT on the server — only loaded after the collector chooses Continue. */
  availableDraft?: Draft | null;
  /** Total DRAFT count for this collector — used for “View all drafts”. */
  draftCount?: number;
  options: Option[];
  chargeRateCard: boolean;
  userPrefill?: UserPrefill;
  savedAddresses?: SavedAddress[];
  artworkImages?: Record<string, string>;
  pricingRules?: CommissionPricingRules;
  /** When set, this brief customizes an existing catalogue work (not a blank-slate commission). */
  sourceWork?: SourceWork | null;
}) {
  const router = useRouter();
  const ui = useUi();
  const cardTopRef = useRef<HTMLDivElement>(null);
  const isCustomize = Boolean(sourceWork);
  const STEPS = isCustomize ? CUSTOMIZE_STEPS : NEW_STEPS;

  const pendingDraft = draftHasProgress(availableDraft) ? availableDraft : null;
  const [draftGate, setDraftGate] = useState<"pick" | "ready">(
    pendingDraft && !initial ? "pick" : "ready",
  );
  const [discardingDraft, setDiscardingDraft] = useState(false);

  const [step, setStep] = useState(0);
  const [maxReached, setMaxReached] = useState(0);
  const [draft, setDraft] = useState<Draft | null>(initial);
  const [description, setDescription] = useState(initial?.description || "");
  const [instructions, setInstructions] = useState(initial?.instructions || "");
  const [configuration, setConfiguration] = useState<Record<string, string>>(() => ({
    ...sourceConfiguration(sourceWork),
    ...(initial?.configuration || {}),
  }));
  const [contact, setContact] = useState<Record<string, string>>(() => ({
    ...emptyContact(userPrefill),
    ...(initial?.contact || {}),
  }));
  const [addressId, setAddressId] = useState("");

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [draftStatus, setDraftStatus] = useState<"" | "saving" | "saved" | "error">("");
  const [progress, setProgress] = useState("");
  const [removingFileId, setRemovingFileId] = useState<string | null>(null);
  const [paymentQuote, setPaymentQuote] = useState<{
    artworkCents: number;
    shippingCents: number;
    zoneLabel?: string;
    payableCents: number;
  } | null>(
    initial?.payableCents
      ? { artworkCents: initial.payableCents, shippingCents: 0, payableCents: initial.payableCents }
      : null,
  );

  const paymentConfirmed = draft?.paymentStatus === "PAID";
  const amountDue = paymentQuote?.payableCents || draft?.payableCents || 0;
  const finishBlocked = step === 4 && amountDue > 0 && !paymentConfirmed;

  // While waiting for wallet / balance confirmation on the payment step, refresh draft status.
  useEffect(() => {
    if (step !== 4 || !draft?.id || paymentConfirmed || amountDue <= 0) return;
    const commissionId = draft.id;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let announced = false;

    async function pollPayment() {
      try {
        const latest = await api<Draft>(`/api/commissions/${commissionId}`);
        if (cancelled) return;
        setDraft(latest);
        if (latest.paymentStatus === "PAID") {
          if (!announced) {
            announced = true;
            ui.setNotice("Payment confirmed. You can finish and view confirmation.", "normal");
          }
          return;
        }
      } catch {
        // Keep polling quietly
      }
      if (!cancelled) timer = setTimeout(pollPayment, 4000);
    }

    timer = setTimeout(pollPayment, 4000);
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
    // ui.setNotice is stable enough for toast; omit full ui object to avoid re-subscribe loops.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, draft?.id, paymentConfirmed, amountDue]);

  const groups = useMemo(() => {
    const map = new Map<string, Option[]>();
    for (const option of options) {
      map.set(option.groupKey, [...(map.get(option.groupKey) || []), option]);
    }
    return [...map.entries()];
  }, [options]);

  const estimate = options
    .filter((option) => Object.values(configuration).includes(option.id) && option.priceCents != null)
    .reduce((sum, option) => sum + (option.priceCents || 0), 0);
  const pricedSelections = options.filter((option) => Object.values(configuration).includes(option.id));
  const allPriced = pricedSelections.length > 0 && pricedSelections.every((option) => option.priceCents != null);

  const selectedLabels = useMemo(() => {
    const byId = new Map(options.map((o) => [o.id, o]));
    return {
      artworkType: configuration.artworkType ? byId.get(configuration.artworkType)?.label : undefined,
      scale: configuration.scale ? byId.get(configuration.scale)?.label : undefined,
      orientation: configuration.orientation ? byId.get(configuration.orientation)?.label : undefined,
      glass: configuration.glass ? byId.get(configuration.glass)?.label : undefined,
      frame: configuration.frame ? byId.get(configuration.frame)?.label : undefined,
      presentation: configuration.presentation ? byId.get(configuration.presentation)?.label : undefined,
    };
  }, [configuration, options]);

  const liveEstimate = useMemo(
    () => calculateCommissionEstimate(selectedLabels, pricingRules),
    [selectedLabels, pricingRules],
  );

  function scrollToCard() {
    cardTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function goToStep(target: number) {
    if (target < 0 || target > 4) return;
    if (target > maxReached) return;
    setError("");
    setStep(target);
    scrollToCard();
  }

  function configurationPayload() {
    const next = { ...configuration };
    if (sourceWork) {
      next.requestType = "CUSTOMIZATION";
      next.sourceProductId = sourceWork.id;
      next.sourceProductSlug = sourceWork.slug;
      next.sourceProductTitle = sourceWork.title;
    }
    return next;
  }

  async function save(extra?: Partial<Draft>) {
    const payload = {
      id: draft?.id,
      description,
      instructions,
      configuration: configurationPayload(),
      contact,
      ...extra,
    };
    const data = await api<Draft>(draft ? `/api/commissions/${draft.id}` : "/api/commissions", {
      method: draft ? "PATCH" : "POST",
      body: JSON.stringify(payload),
    });
    setDraft(data);
    return data;
  }

  async function saveDraftAndExit() {
    if (savingDraft || loading) return;
    setSavingDraft(true);
    setDraftStatus("saving");
    setError("");
    try {
      await save();
      setDraftStatus("saved");
      ui.setNotice("Draft saved. You can return to it anytime.", "normal");
      router.push("/commissions");
    } catch (reason) {
      setDraftStatus("error");
      const msg = reason instanceof Error ? reason.message : "Unable to save draft.";
      setError(msg);
      ui.setNotice(msg, "error");
    } finally {
      setSavingDraft(false);
    }
  }

  async function uploadFiles(list: FileList | File[]) {
    setError("");
    const current = draft || (await save());
    for (const file of [...list]) {
      setProgress(`Uploading ${file.name}…`);
      const body = new FormData();
      body.append("file", file);
      const response = await fetch(`/api/commissions/${current.id}/files`, { method: "POST", body });
      const data = await response.json();
      if (!response.ok) {
        setProgress("");
        throw new Error(data.error || "Upload failed.");
      }
      setDraft(data.commission);
    }
    setProgress("");
    ui.setNotice("Reference file uploaded.", "normal");
  }

  async function removeFile(id: string) {
    if (!draft || removingFileId) return;
    setRemovingFileId(id);
    try {
      const data = await api<{ commission: Draft }>(`/api/commissions/${draft.id}/files/${id}`, { method: "DELETE" });
      setDraft(data.commission);
      ui.setNotice("File removed.", "normal");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not remove file.");
    } finally {
      setRemovingFileId(null);
    }
  }

  function hydrateFromDraft(next: Draft) {
    setDraft(next);
    setDescription(next.description || "");
    setInstructions(next.instructions || "");
    setConfiguration({
      ...sourceConfiguration(sourceWork),
      ...(next.configuration || {}),
    });
    setContact({
      ...emptyContact(userPrefill),
      ...(next.contact || {}),
    });
    setAddressId("");
    setPaymentQuote(
      next.payableCents
        ? { artworkCents: next.payableCents, shippingCents: 0, payableCents: next.payableCents }
        : null,
    );
    setStep(0);
    setMaxReached(0);
    setError("");
  }

  function resetBlankBrief() {
    setDraft(null);
    setDescription("");
    setInstructions("");
    setConfiguration(sourceConfiguration(sourceWork));
    setContact(emptyContact(userPrefill));
    setAddressId("");
    setPaymentQuote(null);
    setStep(0);
    setMaxReached(0);
    setError("");
  }

  function continueSavedDraft() {
    if (!pendingDraft) return;
    hydrateFromDraft(pendingDraft);
    setDraftGate("ready");
    ui.setNotice("Saved draft restored. You can continue where you left off.", "normal");
  }

  function startFreshBrief() {
    if (discardingDraft) return;
    setDiscardingDraft(true);
    setError("");
    // Keep the existing draft — collectors can return to it from Account → Commissions.
    resetBlankBrief();
    setDraftGate("ready");
    ui.setNotice("Starting a new commission. Your previous draft is still saved.", "normal");
    setDiscardingDraft(false);
  }

  function selectDeliveryAddress(nextId: string) {
    setAddressId(nextId);
    if (!nextId) {
      setContact((prev) => ({
        ...prev,
        country: "",
        line1: "",
        line2: "",
        city: "",
        region: "",
        postal: "",
      }));
      return;
    }
    const addr = savedAddresses.find((item) => item.id === nextId);
    if (!addr) return;
    setContact((prev) => ({
      ...prev,
      name: addr.fullName || prev.name,
      phone: addr.phone || prev.phone,
      country: addr.country || "",
      line1: addr.line1 || "",
      line2: addr.line2 || "",
      city: addr.city || "",
      region: addr.region || "",
      postal: addr.postal || "",
    }));
  }

  const selectedSavedAddress = savedAddresses.find((item) => item.id === addressId) || null;

  async function preparePayment(commissionId: string) {
    const data = await api<{
      commission: Draft;
      quote: {
        artworkCents: number;
        shippingCents: number;
        zoneLabel?: string;
        payableCents: number;
      };
    }>(`/api/commissions/${commissionId}/prepare-payment`, { method: "POST" });
    setDraft(data.commission);
    setPaymentQuote(data.quote);
    return data;
  }

  async function next() {
    if (loading) return;
    setError("");
    setLoading(true);
    try {
      if (step === 0 && description.trim().length < 10) {
        throw new Error(
          isCustomize
            ? "Please describe how this work should be tailored (at least a short paragraph)."
            : "Please describe your artwork in at least a sentence (10 characters or more).",
        );
      }
      if (step === 1 && groups.some(([key]) => !configuration[key])) {
        throw new Error("Please select one option in each configuration group.");
      }
      if (step === 3) {
        if (!contact.name?.trim() || !contact.email?.trim() || !contact.country || !contact.line1?.trim() || !contact.city?.trim()) {
          throw new Error("Full name, email address, country, street address, and city are required.");
        }
      }
      const saved = await save();
      setDraftStatus("saved");

      // Leaving details → payment: lock system total so the collector can pay now.
      if (step === 3) {
        await preparePayment(saved.id);
        const nextStep = 4;
        setStep(nextStep);
        setMaxReached((prev) => Math.max(prev, nextStep));
        scrollToCard();
        return;
      }

      if (step === 4) {
        // Ensure payable is locked, then submit only after payment is confirmed.
        if (!saved.payableCents) {
          await preparePayment(saved.id);
        }
        const latest = await api<Draft>(`/api/commissions/${saved.id}`);
        setDraft(latest);
        if ((latest.payableCents || 0) > 0 && latest.paymentStatus !== "PAID") {
          throw new Error("Complete payment above before finishing.");
        }
        const submitted = await api<Draft>(`/api/commissions/${saved.id}/submit`, { method: "POST" });
        ui.setNotice("Commission submitted successfully.", "normal");
        router.push(`/commissions/confirmation/${submitted.reference}`);
        return;
      }
      const nextStep = step + 1;
      setStep(nextStep);
      setMaxReached((prev) => Math.max(prev, nextStep));
      scrollToCard();
    } catch (reason) {
      const msg = reason instanceof Error ? reason.message : "Could not continue.";
      setError(msg);
      ui.setNotice(msg, "error");
    } finally {
      setLoading(false);
    }
  }

  const progressPct = Math.round(((step + 1) / STEPS.length) * 100);

  if (draftGate === "pick" && pendingDraft) {
    const rawPreview = pendingDraft.description?.trim() || "";
    const previewText = rawPreview
      ? rawPreview.slice(0, 140) + (rawPreview.length > 140 ? "…" : "")
      : "Untitled commission";
    const lastSaved = formatDraftSavedAt(pendingDraft.updatedAt);
    const showAllDrafts = draftCount > 1;

    return (
      <div className="cm-layout cm-layout--gate" ref={cardTopRef}>
        <section className="cm-draft-gate" aria-labelledby="cm-draft-gate-title">
          <header className="cm-draft-gate__intro">
            <span className="cm-draft-gate__intro-icon" aria-hidden>
              <Icon name="layers" className="cm-draft-gate__intro-svg" />
            </span>
            <div className="cm-draft-gate__intro-copy">
              <h2 id="cm-draft-gate-title" className="cm-draft-gate__title">
                You have a saved draft
              </h2>
              <p className="cm-draft-gate__desc">Choose how you&apos;d like to proceed with your commission.</p>
            </div>
          </header>

          {error && (
            <p className="cm-error" role="alert">
              <Icon name="alertCircle" className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </p>
          )}

          <div className="cm-draft-gate__choices">
            <article className="cm-draft-choice cm-draft-choice--continue">
              <div className="cm-draft-choice__head">
                <span className="cm-draft-choice__icon" aria-hidden>
                  <Icon name="fileText" className="cm-draft-choice__svg" />
                </span>
                <div className="cm-draft-choice__copy">
                  <h3 className="cm-draft-choice__title">Continue your draft</h3>
                  <p className="cm-draft-choice__text">
                    Pick up where you left off and continue editing your commission brief.
                  </p>
                </div>
              </div>

              <div className="cm-draft-choice__divider" aria-hidden />

              <div className="cm-draft-choice__meta">
                <div className="cm-draft-choice__meta-item">
                  <span className="cm-draft-choice__meta-label">Draft preview</span>
                  <p className="cm-draft-choice__meta-value">{previewText}</p>
                  <p className="cm-draft-choice__meta-ref">Reference {pendingDraft.reference}</p>
                  {showAllDrafts && (
                    <Link href="/account/commissions" className="cm-draft-choice__all">
                      View all drafts
                    </Link>
                  )}
                </div>
                {lastSaved && (
                  <div className="cm-draft-choice__meta-item">
                    <span className="cm-draft-choice__meta-label">Last saved</span>
                    <p className="cm-draft-choice__meta-value">{lastSaved}</p>
                  </div>
                )}
              </div>

              <button
                type="button"
                className="cm-draft-choice__btn cm-draft-choice__btn--primary"
                disabled={discardingDraft}
                onClick={continueSavedDraft}
              >
                <span>Continue draft</span>
                <Icon name="arrowRight" className="cm-draft-choice__btn-icon" />
              </button>
            </article>

            <article className="cm-draft-choice cm-draft-choice--fresh">
              <div className="cm-draft-choice__head">
                <span className="cm-draft-choice__icon" aria-hidden>
                  <Icon name="plus" className="cm-draft-choice__svg cm-draft-choice__svg--plus" />
                </span>
                <div className="cm-draft-choice__copy">
                  <h3 className="cm-draft-choice__title">Create a new commission</h3>
                  <p className="cm-draft-choice__text">Start a fresh brief for a new artwork.</p>
                </div>
              </div>

              <div className="cm-draft-choice__divider" aria-hidden />

              <p className="cm-draft-choice__tip">
                <Icon name="info" className="cm-draft-choice__tip-icon" />
                <span>
                  Starting a new commission won&apos;t delete your existing draft. You can return to it later.
                </span>
              </p>

              <button
                type="button"
                className="cm-draft-choice__btn cm-draft-choice__btn--outline"
                disabled={discardingDraft}
                onClick={startFreshBrief}
              >
                <span>{discardingDraft ? "Starting…" : "Start new commission"}</span>
              </button>
            </article>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="cm-layout" ref={cardTopRef}>
      {/* Compact tablet/mobile progress header */}
      <div className="cm-mobile-progress">
        <div className="cm-mobile-progress__top">
          <span className="cm-mobile-progress__step">
            Step {step + 1} of {STEPS.length} — <strong>{STEPS[step].title}</strong>
          </span>
          <span className="cm-mobile-progress__pct">{progressPct}%</span>
        </div>
        <div className="cm-progress-track" aria-hidden>
          <div className="cm-progress-fill" style={{ width: `${progressPct}%` }} />
        </div>
      </div>

      {/* Desktop vertical stepper sidebar */}
      <aside className="cm-sidebar" aria-label={isCustomize ? "Customization steps" : "Commission steps"}>
        <div className="cm-sidebar__head">
          <div className="cm-sidebar__meta">
            <span className="cm-sidebar__label">Your Commission</span>
            <span className="cm-sidebar__count">
              Step {step + 1} of {STEPS.length}
            </span>
          </div>
          <div className="cm-progress-track" aria-hidden>
            <div className="cm-progress-fill" style={{ width: `${progressPct}%` }} />
          </div>
        </div>

        <ol className="cm-stepper">
          {STEPS.map((item, index) => {
            const isActive = index === step;
            const isCompleted = index < step || (index < maxReached && index !== step && index < 5);
            const canClick = index <= maxReached && index < 5 && !loading;
            return (
              <li
                key={item.num}
                className={`cm-stepper__item${isActive ? " is-active" : ""}${isCompleted ? " is-completed" : ""}`}
                aria-current={isActive ? "step" : undefined}
              >
                <button
                  type="button"
                  className="cm-stepper__btn"
                  disabled={!canClick}
                  onClick={() => goToStep(index)}
                >
                  <span className="cm-stepper__marker" aria-hidden>
                    {isCompleted ? <Icon name="check" className="h-4 w-4" /> : item.num}
                  </span>
                  <span className="cm-stepper__copy">
                    <span className="cm-stepper__title">{item.title}</span>
                    <span className="cm-stepper__sub">{item.sub}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>

        <hr className="cm-sidebar__divider" />

        <button
          type="button"
          className="cm-draft-btn"
          disabled={savingDraft || loading}
          onClick={saveDraftAndExit}
        >
          <Icon name="save" className="h-4 w-4" />
          <span>{savingDraft ? "Saving draft…" : "Save draft & exit"}</span>
        </button>

        {draftStatus === "saved" && (
          <p className="cm-sidebar__status">Draft saved</p>
        )}
      </aside>

      {/* Main step card */}
      <div className="cm-card">
        <div className="cm-card__progress-row">
          <span className="cm-card__step-tag">
            {STEPS[step].num} / 06 &middot; {STEPS[step].title.toUpperCase()}
          </span>
          <span className="cm-card__step-pct">{progressPct}%</span>
        </div>

        {/* STEP 01 — YOUR IDEA / VISION */}
        {step === 0 && (
          <div className="cm-step-body">
            {sourceWork && (
              <div className="mb-5 flex gap-4 rounded-[12px] border border-[#DEDAD4] bg-[#FCFAF7] p-4">
                {sourceWork.image ? (
                  <img
                    src={sourceWork.image}
                    alt={sourceWork.title}
                    className="h-20 w-20 shrink-0 rounded-[8px] object-cover"
                  />
                ) : null}
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#103F38]">
                    Customizing an existing work
                  </p>
                  <p className="mt-1 font-serif text-[22px] font-medium text-[#171917]">{sourceWork.title}</p>
                  <p className="mt-1 text-[13px] text-[#62645F]">
                    {[sourceWork.category, sourceWork.material, sourceWork.dimensions]
                      .filter(Boolean)
                      .join(" · ")}
                    {sourceWork.priceCents != null ? ` · ${formatUsd(sourceWork.priceCents)}` : ""}
                  </p>
                  <p className="mt-2 text-[12.5px] leading-relaxed text-[#806331]">
                    You are requesting changes to this catalogue piece — not starting a brand-new commission from scratch.
                  </p>
                </div>
              </div>
            )}

            <header className="cm-step-header">
              <h2 className="cm-step-header__title">
                {isCustomize ? "Describe Your Customization" : "Tell Us Your Story"}
              </h2>
              <p className="cm-step-header__desc">
                {isCustomize
                  ? `Explain how ${sourceWork?.title || "this artwork"} should be adapted for you — scale, frame, glass, presentation, or other details — while keeping the spirit of the existing work.`
                  : "Every commission begins with a personal inspiration. Share the subject, story, or creative vision behind the artwork you would like to create."}
              </p>
            </header>

            <div className="cm-fields">
              <div className="cm-field">
                <label htmlFor="cm-description" className="cm-label">
                  {isCustomize ? "Your vision for this tailored piece" : "Describe your artwork"}{" "}
                  <span className="cm-required" aria-hidden>*</span>
                </label>
                <textarea
                  id="cm-description"
                  className="cm-textarea cm-textarea--lg"
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder={
                    isCustomize
                      ? `Keep the composition of ${sourceWork?.title || "this work"}, but I need a larger scale for a double-height wall, with a darker frame…`
                      : "Tell us who or what you would like to portray, the story behind your inspiration, and the feeling you would like the artwork to convey."
                  }
                />
              </div>

              <div className="cm-field">
                <label htmlFor="cm-instructions" className="cm-label">
                  Special instructions <span className="cm-optional">(Optional)</span>
                </label>
                <p className="cm-hint">
                  {isCustomize
                    ? "Installation constraints, timeline, or other preferences for adapting this existing work."
                    : "Share any particular details, preferences, or considerations you would like the studio to know."}
                </p>
                <textarea
                  id="cm-instructions"
                  className="cm-textarea"
                  value={instructions}
                  onChange={(event) => setInstructions(event.target.value)}
                  placeholder={
                    isCustomize
                      ? "Wall size, lighting, preferred delivery window…"
                      : "Composition preferences, meaningful details, intended setting, or other requests..."
                  }
                />
              </div>

              <div className="cm-field">
                <h3 className="cm-subsection-title">Reference Files</h3>
                <p className="cm-hint">
                  {isCustomize
                    ? "Upload room photographs or references that show how this existing work should be adapted."
                    : "Upload photographs or documents that help communicate your vision to the studio."}
                </p>
                <UploadZone
                  onFiles={(files) =>
                    uploadFiles(files).catch((reason) => {
                      const msg = reason instanceof Error ? reason.message : "Upload failed.";
                      setError(msg);
                      ui.setNotice(msg, "error");
                    })
                  }
                />
                {progress && (
                  <p className="cm-upload-progress" role="status">
                    {progress}
                  </p>
                )}
                <FileList
                  files={draft?.uploads || []}
                  removingId={removingFileId}
                  onRemove={removeFile}
                />
              </div>
            </div>
          </div>
        )}

        {/* STEP 02 — CONFIGURATION / ADAPTATIONS */}
        {step === 1 && (
          <div className="cm-step-body">
            <header className="cm-step-header">
              <h2 className="cm-step-header__title">
                {isCustomize ? "Choose What to Adapt" : "Define Your Artwork"}
              </h2>
              <p className="cm-step-header__desc">
                {isCustomize
                  ? `Select the form, scale, glass, frame, and presentation you want for a tailored version of ${sourceWork?.title || "this work"}. These choices modify the existing piece rather than inventing a new one from scratch.`
                  : "Explore the form, scale, and presentation of your bespoke glass artwork. Your selections will help the studio understand your vision."}
              </p>
            </header>

            <div className="cm-config-groups">
              {groups.map(([key, items]) => (
                <fieldset key={key} className="cm-config-group">
                  <legend className="cm-config-group__legend">{items[0]?.groupLabel}</legend>

                  {key === "artworkType" ? (
                    <div className="cm-opt-grid cm-opt-grid--photo">
                      {items.map((item) => {
                        const selected = configuration[key] === item.id;
                        const photoSrc =
                          artworkImages[item.label.toLowerCase()] || "/images/commissions/inspiration.webp";
                        return (
                          <label
                            key={item.id}
                            className={`cm-photo-card${selected ? " is-selected" : ""}`}
                          >
                            <input
                              type="radio"
                              name={key}
                              className="sr-only"
                              checked={selected}
                              onChange={() => setConfiguration({ ...configuration, [key]: item.id })}
                            />
                            <div className="cm-photo-card__media">
                              <img src={photoSrc} alt={item.label} className="cm-photo-card__img" />
                            </div>
                            <div className="cm-photo-card__foot">
                              <span className="cm-radio-dot" aria-hidden />
                              <span className="cm-photo-card__title">{item.label}</span>
                            </div>
                            {(() => {
                              const hint = getOptionPriceHint(
                                "artworkType",
                                item.label,
                                selectedLabels.artworkType,
                                selectedLabels.scale,
                                pricingRules,
                              );
                              return hint ? <span className="cm-opt-price">{hint}</span> : null;
                            })()}
                          </label>
                        );
                      })}
                    </div>
                  ) : key === "orientation" ? (
                    <div className="cm-opt-grid cm-opt-grid--4">
                      {items.map((item) => {
                        const selected = configuration[key] === item.id;
                        return (
                          <label
                            key={item.id}
                            className={`cm-visual-card${selected ? " is-selected" : ""}`}
                          >
                            <input
                              type="radio"
                              name={key}
                              className="sr-only"
                              checked={selected}
                              onChange={() => setConfiguration({ ...configuration, [key]: item.id })}
                            />
                            <OrientationDiagram label={item.label} />
                            <span className="cm-visual-card__title">{item.label}</span>
                            {(() => {
                              const hint = getOptionPriceHint(
                                "orientation",
                                item.label,
                                selectedLabels.artworkType,
                                selectedLabels.scale,
                                pricingRules,
                              );
                              return hint ? <span className="cm-opt-price">{hint}</span> : null;
                            })()}
                          </label>
                        );
                      })}
                    </div>
                  ) : key === "glass" ? (
                    <div className="cm-opt-grid cm-opt-grid--3">
                      {items.map((item) => {
                        const selected = configuration[key] === item.id;
                        return (
                          <label
                            key={item.id}
                            className={`cm-visual-card${selected ? " is-selected" : ""}`}
                          >
                            <input
                              type="radio"
                              name={key}
                              className="sr-only"
                              checked={selected}
                              onChange={() => setConfiguration({ ...configuration, [key]: item.id })}
                            />
                            <GlassSwatch label={item.label} />
                            <span className="cm-visual-card__title">{item.label}</span>
                            {(() => {
                              const hint = getOptionPriceHint(
                                "glass",
                                item.label,
                                selectedLabels.artworkType,
                                selectedLabels.scale,
                                pricingRules,
                              );
                              return hint ? <span className="cm-opt-price">{hint}</span> : null;
                            })()}
                          </label>
                        );
                      })}
                    </div>
                  ) : key === "frame" || key === "presentation" ? (
                    <div className="cm-opt-grid cm-opt-grid--3">
                      {items.map((item) => {
                        const selected = configuration[key] === item.id;
                        return (
                          <label
                            key={item.id}
                            className={`cm-visual-card${selected ? " is-selected" : ""}`}
                          >
                            <input
                              type="radio"
                              name={key}
                              className="sr-only"
                              checked={selected}
                              onChange={() => setConfiguration({ ...configuration, [key]: item.id })}
                            />
                            <FrameOrPresentationDiagram group={key} label={item.label} />
                            <span className="cm-visual-card__title">{item.label}</span>
                            {(() => {
                              const hint = getOptionPriceHint(
                                key === "frame" ? "frame" : "presentation",
                                item.label,
                                selectedLabels.artworkType,
                                selectedLabels.scale,
                                pricingRules,
                              );
                              return hint ? <span className="cm-opt-price">{hint}</span> : null;
                            })()}
                          </label>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="cm-opt-grid cm-opt-grid--2">
                      {items.map((item) => {
                        const selected = configuration[key] === item.id;
                        return (
                          <label
                            key={item.id}
                            className={`cm-scale-card${selected ? " is-selected" : ""}`}
                          >
                            <input
                              type="radio"
                              name={key}
                              className="sr-only"
                              checked={selected}
                              onChange={() => setConfiguration({ ...configuration, [key]: item.id })}
                            />
                            <span className="cm-radio-dot" aria-hidden />
                            <span className="cm-scale-card__copy">
                              <span className="cm-scale-card__title">{item.label}</span>
                              {(() => {
                                const hint = getOptionPriceHint(
                                  "scale",
                                  item.label,
                                  selectedLabels.artworkType,
                                  selectedLabels.scale,
                                  pricingRules,
                                );
                                return hint ? <span className="cm-opt-price">{hint}</span> : null;
                              })()}
                            </span>
                            <Icon name="ruler" className="cm-scale-card__icon" />
                          </label>
                        );
                      })}
                    </div>
                  )}
                </fieldset>
              ))}
            </div>

            <div className="mt-6">
              <CommissionEstimatePanel estimate={liveEstimate} />
            </div>
          </div>
        )}

        {/* STEP 03 — REVIEW */}
        {step === 2 && (
          <div className="cm-step-body">
            <header className="cm-step-header">
              <h2 className="cm-step-header__title">
                {isCustomize ? "Review Your Customization" : "Review Your Commission"}
              </h2>
              <p className="cm-step-header__desc">
                {isCustomize
                  ? `Confirm how ${sourceWork?.title || "this work"} should be adapted before continuing.`
                  : "Take a moment to review your inspiration, artwork preferences, and reference files before continuing."}
              </p>
            </header>

            <div className="mb-6">
              <CommissionEstimatePanel estimate={liveEstimate} compact />
            </div>

            <div className="cm-review-stack">
              <section className="cm-review-section">
                <div className="cm-review-section__head">
                  <h3 className="cm-review-section__title">
                    {isCustomize ? "Your Customization Vision" : "Your Inspiration"}
                  </h3>
                  <button type="button" className="cm-edit-link" onClick={() => goToStep(0)}>
                    Edit
                  </button>
                </div>
                {isCustomize && sourceWork && (
                  <p className="mb-3 text-[13px] font-medium text-[#103F38]">
                    Based on existing work: {sourceWork.title}
                  </p>
                )}
                <p className="cm-review-text">{description}</p>
                {instructions.trim() && (
                  <div className="cm-review-subblock">
                    <p className="cm-review-sublabel">Special Instructions</p>
                    <p className="cm-review-text cm-review-text--muted">{instructions}</p>
                  </div>
                )}
              </section>

              <section className="cm-review-section">
                <div className="cm-review-section__head">
                  <h3 className="cm-review-section__title">
                    {isCustomize ? "Requested Adaptations" : "Artwork Configuration"}
                  </h3>
                  <button type="button" className="cm-edit-link" onClick={() => goToStep(1)}>
                    {isCustomize ? "Edit Adaptations" : "Edit Configuration"}
                  </button>
                </div>
                <dl className="cm-spec-list">
                  {groups.map(([key, items]) => {
                    const selected = items.find((item) => item.id === configuration[key]);
                    return (
                      <div key={key} className="cm-spec-list__row">
                        <dt className="cm-spec-list__term">
                          <Icon name={GROUP_ICONS[key] || "layers"} className="cm-spec-list__icon" />
                          <span>{items[0]?.groupLabel}</span>
                        </dt>
                        <dd className="cm-spec-list__val">{selected?.label || "Not selected"}</dd>
                      </div>
                    );
                  })}
                </dl>
              </section>

              <section className="cm-review-section">
                <div className="cm-review-section__head">
                  <h3 className="cm-review-section__title">
                    Reference Files ({draft?.uploads.length || 0})
                  </h3>
                  <button type="button" className="cm-edit-link" onClick={() => goToStep(0)}>
                    Manage Files
                  </button>
                </div>
                {draft?.uploads.length ? (
                  <ul className="cm-review-files">
                    {draft.uploads.map((file) => (
                      <li key={file.id} className="cm-review-files__item">
                        <Icon name={file.mime.startsWith("image/") ? "image" : "fileText"} className="h-4 w-4 text-[#103F38]" />
                        <span className="cm-review-files__name">{file.originalName}</span>
                        <span className="cm-review-files__size">{formatFileSize(file.size)}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="cm-review-text cm-review-text--muted">
                    No reference files attached yet. You may still continue or return to Step 01 to upload photographs.
                  </p>
                )}
              </section>

              <div className="cm-info-panel">
                <div className="cm-info-panel__icon" aria-hidden>
                  <Icon name="info" className="h-[22px] w-[22px]" />
                </div>
                <div>
                  <h3 className="cm-info-panel__title">Price &amp; production time</h3>
                  <p className="cm-info-panel__text">
                    {liveEstimate.estimatedMinCents != null && liveEstimate.estimatedMaxCents != null
                      ? `Rate-card estimate ${formatMoneyRange(liveEstimate.estimatedMinCents, liveEstimate.estimatedMaxCents)}. Shipping is added on the payment step, and you can pay the locked total immediately.`
                      : allPriced && chargeRateCard
                        ? `Rate-card total ${formatUsd(estimate)}. This can be paid on the next steps.`
                        : "Complete the configuration above to see your rate-card estimate. Shipping is calculated on the payment step."}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 04 — YOUR DETAILS */}
        {step === 3 && (
          <div className="cm-step-body">
            <header className="cm-step-header">
              <h2 className="cm-step-header__title">Your Contact &amp; Delivery Details</h2>
              <p className="cm-step-header__desc">
                Provide the information the studio needs to communicate with you and arrange the potential delivery of your artwork.
              </p>
            </header>

            <div className="cm-details-sections">
              <section className="cm-details-section">
                <h3 className="cm-subsection-title">Contact Information</h3>
                <div className="cm-form-grid">
                  <div className="cm-field">
                    <label htmlFor="cm-name" className="cm-label">
                      Full name <span className="cm-required" aria-hidden>*</span>
                    </label>
                    <input
                      id="cm-name"
                      type="text"
                      autoComplete="name"
                      className="cm-input"
                      value={contact.name || ""}
                      onChange={(event) => setContact({ ...contact, name: event.target.value })}
                    />
                  </div>

                  <div className="cm-field">
                    <label htmlFor="cm-email" className="cm-label">
                      Email address <span className="cm-required" aria-hidden>*</span>
                    </label>
                    <input
                      id="cm-email"
                      type="email"
                      autoComplete="email"
                      className="cm-input"
                      value={contact.email || ""}
                      onChange={(event) => setContact({ ...contact, email: event.target.value })}
                    />
                  </div>

                  <div className="cm-field cm-field--full">
                    <label htmlFor="cm-phone" className="cm-label">
                      Phone number <span className="cm-optional">(Optional)</span>
                    </label>
                    <input
                      id="cm-phone"
                      type="tel"
                      autoComplete="tel"
                      className="cm-input"
                      value={contact.phone || ""}
                      onChange={(event) => setContact({ ...contact, phone: event.target.value })}
                    />
                  </div>
                </div>
              </section>

              <section className="cm-details-section">
                <h3 className="cm-subsection-title">Delivery Information</h3>
                {savedAddresses.length > 0 && (
                  <div className="cm-field cm-field--full cm-address-choice">
                    <label htmlFor="cm-saved-address" className="cm-label">
                      Delivery address
                    </label>
                    <div className="cm-select-wrap">
                      <select
                        id="cm-saved-address"
                        className="cm-input cm-select"
                        value={addressId}
                        onChange={(event) => selectDeliveryAddress(event.target.value)}
                      >
                        <option value="">Enter a new address</option>
                        {savedAddresses.map((addr) => (
                          <option key={addr.id} value={addr.id}>
                            {addr.fullName} — {addr.line1}, {addr.city} ({addr.country})
                          </option>
                        ))}
                      </select>
                      <span className="cm-select-chevron" aria-hidden>
                        <Icon name="chevronDown" className="h-4 w-4" />
                      </span>
                    </div>
                    <p className="cm-field-hint">
                      {selectedSavedAddress
                        ? "Using an address saved in your profile. Change the menu to enter a different address."
                        : "Choose a saved profile address, or enter a new delivery address below."}
                    </p>
                  </div>
                )}
                {selectedSavedAddress ? (
                  <div className="cm-saved-address-summary" role="status">
                    <Icon name="pin" className="h-4 w-4 shrink-0 text-[#103F38]" />
                    <div>
                      <p className="cm-saved-address-summary__title">{selectedSavedAddress.fullName}</p>
                      <p className="cm-saved-address-summary__text">
                        {[
                          selectedSavedAddress.line1,
                          selectedSavedAddress.line2,
                          selectedSavedAddress.city,
                          selectedSavedAddress.region,
                          selectedSavedAddress.postal,
                          selectedSavedAddress.country,
                        ]
                          .filter(Boolean)
                          .join(", ")}
                      </p>
                    </div>
                  </div>
                ) : (
                <div className="cm-form-grid">
                  <div className="cm-field">
                    <label htmlFor="cm-country" className="cm-label">
                      Country <span className="cm-required" aria-hidden>*</span>
                    </label>
                    <div className="cm-select-wrap">
                      <select
                        id="cm-country"
                        autoComplete="country"
                        className="cm-input cm-select"
                        value={contact.country || ""}
                        onChange={(event) => setContact({ ...contact, country: event.target.value })}
                      >
                        <option value="">Select country</option>
                        {countries.map(([code, name]) => (
                          <option key={code} value={code}>
                            {name}
                          </option>
                        ))}
                      </select>
                      <span className="cm-select-chevron" aria-hidden>
                        <Icon name="chevronDown" className="h-4 w-4" />
                      </span>
                    </div>
                  </div>

                  <div className="cm-field">
                    <label htmlFor="cm-city" className="cm-label">
                      City <span className="cm-required" aria-hidden>*</span>
                    </label>
                    <input
                      id="cm-city"
                      type="text"
                      autoComplete="address-level2"
                      className="cm-input"
                      value={contact.city || ""}
                      onChange={(event) => setContact({ ...contact, city: event.target.value })}
                    />
                  </div>

                  <div className="cm-field">
                    <label htmlFor="cm-line1" className="cm-label">
                      Address <span className="cm-required" aria-hidden>*</span>
                    </label>
                    <input
                      id="cm-line1"
                      type="text"
                      autoComplete="address-line1"
                      className="cm-input"
                      value={contact.line1 || ""}
                      onChange={(event) => setContact({ ...contact, line1: event.target.value })}
                    />
                  </div>

                  <div className="cm-field">
                    <label htmlFor="cm-line2" className="cm-label">
                      Address line 2 <span className="cm-optional">(Optional)</span>
                    </label>
                    <input
                      id="cm-line2"
                      type="text"
                      autoComplete="address-line2"
                      className="cm-input"
                      value={contact.line2 || ""}
                      onChange={(event) => setContact({ ...contact, line2: event.target.value })}
                    />
                  </div>

                  <div className="cm-field">
                    <label htmlFor="cm-region" className="cm-label">
                      Region or state <span className="cm-optional">(Optional)</span>
                    </label>
                    <input
                      id="cm-region"
                      type="text"
                      autoComplete="address-level1"
                      className="cm-input"
                      value={contact.region || ""}
                      onChange={(event) => setContact({ ...contact, region: event.target.value })}
                    />
                  </div>

                  <div className="cm-field">
                    <label htmlFor="cm-postal" className="cm-label">
                      Postal code <span className="cm-optional">(Optional)</span>
                    </label>
                    <input
                      id="cm-postal"
                      type="text"
                      autoComplete="postal-code"
                      className="cm-input"
                      value={contact.postal || ""}
                      onChange={(event) => setContact({ ...contact, postal: event.target.value })}
                    />
                  </div>

                  <div className="cm-field cm-field--full">
                    <label htmlFor="cm-notes" className="cm-label">
                      Notes for delivery <span className="cm-optional">(Optional)</span>
                    </label>
                    <textarea
                      id="cm-notes"
                      className="cm-textarea"
                      value={contact.notes || ""}
                      onChange={(event) => setContact({ ...contact, notes: event.target.value })}
                      placeholder="Preferred contact hours, architectural access notes, or crating considerations..."
                    />
                  </div>
                </div>
                )}
                {selectedSavedAddress && (
                  <div className="cm-field cm-field--full" style={{ marginTop: "1rem" }}>
                    <label htmlFor="cm-notes-saved" className="cm-label">
                      Notes for delivery <span className="cm-optional">(Optional)</span>
                    </label>
                    <textarea
                      id="cm-notes-saved"
                      className="cm-textarea"
                      value={contact.notes || ""}
                      onChange={(event) => setContact({ ...contact, notes: event.target.value })}
                      placeholder="Preferred contact hours, architectural access notes, or crating considerations..."
                    />
                  </div>
                )}
              </section>

              <p className="cm-privacy-note">
                Your details are used solely to review and coordinate your commission in accordance with our{" "}
                <Link href="/privacy" className="cm-privacy-note__link">
                  Privacy Policy
                </Link>
                .
              </p>
            </div>
          </div>
        )}

        {/* STEP 05 — PAYMENT (immediate — no admin approval) */}
        {step === 4 && (
          <div className="cm-step-body">
            <header className="cm-step-header">
              <h2 className="cm-step-header__title">Pay now</h2>
              <p className="cm-step-header__desc">
                {isCustomize
                  ? `Your customization total for ${sourceWork?.title || "this work"} is ready. Pay with account balance or crypto wallet — no studio approval is required.`
                  : "Your commission total (artwork estimate + shipping from Switzerland) is ready. Pay now — no studio approval is required."}
              </p>
            </header>

            <div className="cm-payment-stack">
              <section className="cm-pay-card">
                <div className="cm-pay-card__head">
                  <div className="cm-pay-card__icon" aria-hidden>
                    <Icon name="wallet" className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="cm-pay-card__title">
                      {(paymentQuote?.payableCents || draft?.payableCents)
                        ? `Amount due — ${formatUsd(paymentQuote?.payableCents || draft?.payableCents || 0)}`
                        : "Calculating total…"}
                    </h3>
                    <p className="cm-pay-card__desc">
                      System-calculated artwork price plus shipping. Pay immediately with account balance or a crypto wallet.
                    </p>
                  </div>
                </div>

                <dl className="cm-pay-rows">
                  <div className="cm-pay-rows__item">
                    <dt>Artwork estimate</dt>
                    <dd>
                      {paymentQuote
                        ? formatUsd(paymentQuote.artworkCents)
                        : liveEstimate.estimatedMinCents != null && liveEstimate.estimatedMaxCents != null
                          ? `${formatUsd(liveEstimate.estimatedMinCents)} – ${formatUsd(liveEstimate.estimatedMaxCents)}`
                          : "—"}
                    </dd>
                  </div>
                  <div className="cm-pay-rows__item">
                    <dt>Shipping{paymentQuote?.zoneLabel ? ` · ${paymentQuote.zoneLabel}` : " from Switzerland"}</dt>
                    <dd>{paymentQuote ? formatUsd(paymentQuote.shippingCents) : "Included in total"}</dd>
                  </div>
                  <div className="cm-pay-rows__item">
                    <dt>Payment status</dt>
                    <dd>{paymentConfirmed ? "Paid" : "Awaiting payment"}</dd>
                  </div>
                  <div className="cm-pay-rows__item cm-pay-rows__item--total">
                    <dt>Amount due</dt>
                    <dd>
                      {formatUsd(paymentQuote?.payableCents || draft?.payableCents || 0)}
                    </dd>
                  </div>
                </dl>
              </section>

              {paymentConfirmed ? (
                <div className="rounded-[12px] border border-[#103F38]/30 bg-[#E9EDE6] px-4 py-4 text-sm text-[#103F38]">
                  Payment confirmed. You can finish and view your confirmation.
                </div>
              ) : draft?.id && (paymentQuote?.payableCents || draft.payableCents) ? (
                <PaymentPanel
                  commissionId={draft.id}
                  canPay
                  amountCents={paymentQuote?.payableCents || draft.payableCents}
                  amountLabel={formatUsd(paymentQuote?.payableCents || draft.payableCents || 0)}
                  onPaid={() => {
                    setDraft((prev) => (prev ? { ...prev, paymentStatus: "PAID" } : prev));
                  }}
                />
              ) : (
                <p className="text-sm text-[#806331]">Preparing your payable total…</p>
              )}

              <section className="cm-next-steps">
                <h3 className="cm-subsection-title">What happens next?</h3>
                <div className="cm-next-steps__grid">
                  <div className="cm-next-step">
                    <span className="cm-next-step__icon" aria-hidden>
                      <Icon name="wallet" className="h-[18px] w-[18px]" />
                    </span>
                    <h4 className="cm-next-step__title">Pay immediately</h4>
                    <p className="cm-next-step__text">Use account balance or crypto wallet on this step.</p>
                  </div>
                  <div className="cm-next-step">
                    <span className="cm-next-step__icon" aria-hidden>
                      <Icon name="send" className="h-[18px] w-[18px]" />
                    </span>
                    <h4 className="cm-next-step__title">Finish brief</h4>
                    <p className="cm-next-step__text">Confirm below to send your brief to the studio.</p>
                  </div>
                  <div className="cm-next-step">
                    <span className="cm-next-step__icon" aria-hidden>
                      <Icon name="fileText" className="h-[18px] w-[18px]" />
                    </span>
                    <h4 className="cm-next-step__title">Studio production</h4>
                    <p className="cm-next-step__text">After payment, the studio begins design preparation.</p>
                  </div>
                </div>
              </section>
            </div>
          </div>
        )}

        {error && (
          <p className="cm-error" role="alert">
            <Icon name="alertCircle" className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </p>
        )}

        {/* Footer action bar */}
        <div className="cm-action-bar">
          <div>
            {step > 0 ? (
              <button
                type="button"
                className="cm-btn cm-btn--secondary"
                disabled={loading}
                onClick={() => {
                  setError("");
                  setStep((value) => value - 1);
                  scrollToCard();
                }}
              >
                <Icon name="arrowLeft" className="h-[18px] w-[18px]" />
                <span>Back</span>
              </button>
            ) : (
              <button
                type="button"
                className="cm-btn cm-btn--secondary"
                disabled={savingDraft || loading}
                onClick={saveDraftAndExit}
              >
                <Icon name="save" className="h-[18px] w-[18px]" />
                <span>{savingDraft ? "Saving…" : "Save draft & exit"}</span>
              </button>
            )}
          </div>

          <div className="cm-action-bar__right">
            <button
              type="button"
              className="cm-btn cm-btn--primary"
              disabled={loading || finishBlocked}
              aria-busy={loading}
              title={finishBlocked ? "Complete payment above to continue" : undefined}
              onClick={next}
            >
              <span>
                {loading
                  ? step === 4
                    ? "Finishing…"
                    : step === 3
                      ? "Calculating total…"
                      : "Saving…"
                  : step === 0
                    ? isCustomize
                      ? "Continue to Adaptations"
                      : "Continue to Configuration"
                    : step === 1
                      ? "Continue to Review"
                      : step === 2
                        ? "Continue to Your Details"
                        : step === 3
                          ? "Continue to Payment"
                          : "Finish & view confirmation"}
              </span>
              <Icon name={step === 4 ? "send" : "arrowRight"} className="h-[18px] w-[18px]" />
            </button>
            {step === 4 && (
              <p className="cm-submit-note">
                {finishBlocked
                  ? "Pay above with balance or wallet. Finish unlocks after payment is confirmed."
                  : "Payment confirmed. Finishing sends your brief — no admin approval is required."}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function OrientationDiagram({ label }: { label: string }) {
  const lower = label.toLowerCase();
  return (
    <div className="cm-diagram" aria-hidden>
      {lower.includes("vertical") ? (
        <svg viewBox="0 0 44 44" className="h-11 w-11" fill="none" stroke="currentColor" strokeWidth="1.5">
          <rect x="12" y="5" width="20" height="34" rx="2" />
        </svg>
      ) : lower.includes("horizontal") ? (
        <svg viewBox="0 0 44 44" className="h-11 w-11" fill="none" stroke="currentColor" strokeWidth="1.5">
          <rect x="5" y="12" width="34" height="20" rx="2" />
        </svg>
      ) : lower.includes("square") ? (
        <svg viewBox="0 0 44 44" className="h-11 w-11" fill="none" stroke="currentColor" strokeWidth="1.5">
          <rect x="9" y="9" width="26" height="26" rx="2" />
        </svg>
      ) : (
        <svg viewBox="0 0 44 44" className="h-11 w-11" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M22 6 35 13.5v17L22 38 9 30.5v-17L22 6Zm0 15 13-7.5M22 21v17M22 21 9 13.5" />
        </svg>
      )}
    </div>
  );
}

function GlassSwatch({ label }: { label: string }) {
  const lower = label.toLowerCase();
  const variant = lower.includes("turquoise")
    ? "turquoise"
    : lower.includes("studio")
      ? "studio"
      : "clear";
  return <span className={`cm-swatch cm-swatch--${variant}`} aria-hidden />;
}

function FrameOrPresentationDiagram({ group, label }: { group: string; label: string }) {
  const lower = label.toLowerCase();
  return (
    <div className="cm-diagram" aria-hidden>
      {group === "frame" ? (
        lower.includes("black") ? (
          <svg viewBox="0 0 44 44" className="h-11 w-11" fill="none" stroke="currentColor">
            <rect x="8" y="8" width="28" height="28" rx="1.5" strokeWidth="3.5" />
            <rect x="13" y="13" width="18" height="18" strokeWidth="1" opacity="0.45" />
          </svg>
        ) : lower.includes("no frame") ? (
          <svg viewBox="0 0 44 44" className="h-11 w-11" fill="none" stroke="currentColor" strokeWidth="1.4" strokeDasharray="3 3">
            <rect x="9" y="9" width="26" height="26" rx="1.5" />
          </svg>
        ) : (
          <Icon name="layers" className="h-8 w-8" />
        )
      ) : lower.includes("wall") ? (
        <svg viewBox="0 0 44 44" className="h-11 w-11" fill="none" stroke="currentColor" strokeWidth="1.5">
          <line x1="6" y1="36" x2="38" y2="36" />
          <rect x="13" y="8" width="18" height="20" rx="1.5" />
        </svg>
      ) : lower.includes("plinth") ? (
        <svg viewBox="0 0 44 44" className="h-11 w-11" fill="none" stroke="currentColor" strokeWidth="1.5">
          <rect x="14" y="7" width="16" height="14" rx="1.5" />
          <rect x="16" y="21" width="12" height="16" />
        </svg>
      ) : (
        <Icon name="landmark" className="h-8 w-8" />
      )}
    </div>
  );
}

function UploadZone({ onFiles }: { onFiles: (files: FileList) => void }) {
  const [over, setOver] = useState(false);
  return (
    <label
      className={`cm-dropzone${over ? " is-over" : ""}`}
      onDragOver={(event) => {
        event.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(event) => {
        event.preventDefault();
        setOver(false);
        if (event.dataTransfer.files.length) onFiles(event.dataTransfer.files);
      }}
    >
      <input
        className="sr-only"
        type="file"
        multiple
        accept=".jpg,.jpeg,.png,.webp,.gif,.pdf,.txt,.doc,.docx,image/*,application/pdf,text/plain"
        onChange={(event) => {
          if (event.target.files?.length) onFiles(event.target.files);
          event.target.value = "";
        }}
      />
      <span className="cm-dropzone__icon" aria-hidden>
        <Icon name="upload" className="h-7 w-7" />
      </span>
      <span className="cm-dropzone__title">Drag and drop your reference files here</span>
      <span className="cm-dropzone__sub">
        <span className="cm-dropzone__browse">or browse files</span>
      </span>
      <span className="cm-dropzone__meta">Photographs, PDFs, or text documents — up to 20 MB per file</span>
    </label>
  );
}

function FileList({
  files,
  removingId,
  onRemove,
}: {
  files: Upload[];
  removingId: string | null;
  onRemove: (id: string) => void;
}) {
  if (!files.length) return null;
  return (
    <ul className="cm-file-list">
      {files.map((file) => {
        const isImage = file.mime.startsWith("image/");
        return (
          <li key={file.id} className="cm-file-row">
            <span className="cm-file-row__thumb" aria-hidden>
              <Icon name={isImage ? "image" : "fileText"} className="h-5 w-5" />
            </span>
            <div className="cm-file-row__copy">
              <p className="cm-file-row__name">{file.originalName}</p>
              <p className="cm-file-row__meta">
                {formatFileSize(file.size)} &middot; Uploaded
              </p>
            </div>
            <button
              type="button"
              className="cm-file-row__remove"
              disabled={removingId === file.id}
              onClick={() => onRemove(file.id)}
              aria-label={`Remove ${file.originalName}`}
            >
              <Icon name="trash" className="h-4 w-4" />
              <span>{removingId === file.id ? "Removing…" : "Remove"}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
