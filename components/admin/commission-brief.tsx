"use client";

import { useState } from "react";
import { pushAdminToast } from "@/components/admin/admin-alerts";

export type CommissionBriefUpload = {
  id: string;
  originalName: string;
  mimeType: string;
  size: number;
};

export type CommissionBriefProps = {
  commissionId: string;
  description: string;
  instructions: string | null;
  specs: { key: string; label: string; value: string }[];
  contact: Record<string, string>;
  uploads: CommissionBriefUpload[];
};

function SvgIcon({ size = 20, className = "", children }: { size?: number; className?: string; children: React.ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      {children}
    </svg>
  );
}

function SpecIcon({ specKey, value }: { specKey: string; value: string }) {
  const k = specKey.toLowerCase();
  const v = value.toLowerCase();

  if (k.includes("scale") || k.includes("size")) {
    return (
      <SvgIcon>
        <path d="M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.41 2.41 0 0 1 0-3.4l2.6-2.6a2.41 2.41 0 0 1 3.4 0Z" />
        <path d="m14.5 12.5 2-2" />
        <path d="m11.5 9.5 2-2" />
        <path d="m8.5 6.5 2-2" />
        <path d="m17.5 15.5 2-2" />
      </SvgIcon>
    );
  }

  if (k.includes("orientation")) {
    if (v.includes("vertical")) {
      return (
        <SvgIcon>
          <rect width="12" height="20" x="6" y="2" rx="2" />
        </SvgIcon>
      );
    }
    if (v.includes("square")) {
      return (
        <SvgIcon>
          <rect width="18" height="18" x="3" y="3" rx="2" />
        </SvgIcon>
      );
    }
    if (v.includes("free")) {
      return (
        <SvgIcon>
          <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
          <path d="m3.3 7 8.7 5 8.7-5" />
          <path d="M12 22V12" />
        </SvgIcon>
      );
    }
    return (
      <SvgIcon>
        <rect width="20" height="12" x="2" y="6" rx="2" />
      </SvgIcon>
    );
  }

  if (k.includes("glass")) {
    return (
      <SvgIcon>
        <path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z" />
        <path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65" />
        <path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65" />
      </SvgIcon>
    );
  }

  if (k.includes("fram")) {
    if (v.includes("no frame") || v.includes("unframed")) {
      return (
        <SvgIcon>
          <path d="M5 3a2 2 0 0 0-2 2" />
          <path d="M19 3a2 2 0 0 1 2 2" />
          <path d="M21 19a2 2 0 0 1-2 2" />
          <path d="M5 21a2 2 0 0 1-2-2" />
          <path d="M9 3h1" />
          <path d="M9 21h1" />
          <path d="M14 3h1" />
          <path d="M14 21h1" />
          <path d="M3 9v1" />
          <path d="M21 9v1" />
          <path d="M3 14v1" />
          <path d="M21 14v1" />
        </SvgIcon>
      );
    }
    return (
      <SvgIcon>
        <line x1="22" x2="2" y1="6" y2="6" />
        <line x1="22" x2="2" y1="18" y2="18" />
        <line x1="6" x2="6" y1="2" y2="22" />
        <line x1="18" x2="18" y1="2" y2="22" />
      </SvgIcon>
    );
  }

  if (k.includes("present")) {
    if (v.includes("site") || v.includes("architect")) {
      return (
        <SvgIcon>
          <path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z" />
          <path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2" />
          <path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2" />
        </SvgIcon>
      );
    }
    if (v.includes("wall")) {
      return (
        <SvgIcon>
          <line x1="22" x2="2" y1="6" y2="6" />
          <line x1="22" x2="2" y1="18" y2="18" />
          <line x1="6" x2="6" y1="2" y2="22" />
          <line x1="18" x2="18" y1="2" y2="22" />
        </SvgIcon>
      );
    }
    // Custom gallery pedestal outline icon
    return (
      <SvgIcon>
        <path d="M5 6h14" />
        <path d="M7 6v12" />
        <path d="M17 6v12" />
        <path d="M4 18h16" />
        <path d="M6 21h12" />
      </SvgIcon>
    );
  }

  // Default: Artwork type (Frame)
  return (
    <SvgIcon>
      <line x1="22" x2="2" y1="6" y2="6" />
      <line x1="22" x2="2" y1="18" y2="18" />
      <line x1="6" x2="6" y1="2" y2="22" />
      <line x1="18" x2="18" y1="2" y2="22" />
    </SvgIcon>
  );
}

function glassSwatchColor(value: string): string | null {
  const v = value.toLowerCase();
  if (v.includes("turquoise")) return "#65AFA5";
  if (v.includes("clear")) return "#E3EAE8";
  if (v.includes("studio")) return "#D7D2C5";
  return null;
}

function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function detectConfigurationReview(specs: { key: string; label: string; value: string }[]): string | null {
  const byKey = new Map(specs.map((s) => [s.key.toLowerCase(), s.value.toLowerCase()]));
  const type = byKey.get("type") || byKey.get("artworktype") || "";
  const framing = byKey.get("framing") || byKey.get("frame") || "";
  const presentation = byKey.get("presentation") || "";

  if (type.includes("framed") && framing.includes("no frame") && presentation.includes("plinth")) {
    return "Confirm whether the requested framed portrait should be produced without a frame and presented on a plinth.";
  }
  if (type.includes("framed") && framing.includes("no frame")) {
    return "Confirm whether the requested framed portrait should be produced without a frame.";
  }
  return null;
}

export function CommissionBriefCard({
  commissionId,
  description,
  instructions,
  specs,
  contact,
  uploads,
}: CommissionBriefProps) {
  const [copied, setCopied] = useState(false);

  const reviewNotice = detectConfigurationReview(specs);
  const fullName = contact.name?.trim() || "";
  const email = contact.email?.trim() || "";
  const phone = contact.phone?.trim() || "";
  const deliveryNotes = contact.notes?.trim() || contact.deliveryNotes?.trim() || "";

  const addressLines = [
    contact.line1?.trim(),
    contact.line2?.trim(),
    [contact.city?.trim(), contact.region?.trim() || contact.state?.trim(), contact.postal?.trim() || contact.postalCode?.trim()]
      .filter(Boolean)
      .join(", "),
    contact.country?.trim(),
  ].filter((line): line is string => Boolean(line));

  async function handleCopyEmail() {
    if (!email) return;
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      pushAdminToast("Client email copied to clipboard.", "normal");
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      pushAdminToast("Could not copy email address.", "error");
    }
  }

  return (
    <section
      aria-labelledby="commission-brief-heading"
      className="w-full rounded-[16px] border border-[#DEDAD4] bg-[#FAF7F3] p-5 shadow-[0_4px_16px_rgba(36,30,23,0.035)] sm:p-7 md:p-8"
      style={{ containerType: "inline-size" }}
    >
      {/* Section 01 — Commission Brief Header */}
      <header className="flex items-center gap-4 border-b border-[#DEDAD4] pb-6">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[12px] bg-[#E9EDE6] text-[#103F38]">
          <SvgIcon size={24}>
            <rect width="8" height="4" x="8" y="2" rx="1" ry="1" />
            <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
            <path d="M12 11h4" />
            <path d="M12 16h4" />
            <path d="M8 11h.01" />
            <path d="M8 16h.01" />
          </SvgIcon>
        </div>
        <div className="min-w-0">
          <h2
            id="commission-brief-heading"
            className="font-serif text-[28px] font-medium leading-[1.2] tracking-[-0.5px] text-[#171917] sm:text-[32px]"
          >
            Commission Brief
          </h2>
          <p className="mt-1 text-[13.5px] leading-[1.6] text-[#62645F]">
            Customer requirements and artwork specifications.
          </p>
        </div>
      </header>

      <div className="mt-6 space-y-6">
        {/* Section 02 — Artwork Vision */}
        <section aria-labelledby="brief-vision-heading">
          <div className="mb-4 flex items-center gap-2.5 text-[#103F38]">
            <SvgIcon size={20}>
              <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
              <path d="M14 2v4a2 2 0 0 0 2 2h4" />
              <path d="M10 9H8" />
              <path d="M16 13H8" />
              <path d="M16 17H8" />
            </SvgIcon>
            <h3 id="brief-vision-heading" className="font-serif text-[21px] font-medium leading-[1.3] text-[#171917] sm:text-[22px]">
              Artwork Vision
            </h3>
          </div>

          <div className="space-y-4">
            <div>
              <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.8px] text-[#62645F]">
                Client Description
              </p>
              <div className="min-h-[56px] w-full rounded-[10px] border border-[#DEDAD4] bg-[#F0EDE7] px-4 py-4 text-[14.5px] leading-[1.7] text-[#454945] whitespace-pre-wrap break-words sm:px-5">
                {description?.trim() ? (
                  description
                ) : (
                  <span className="text-[#62645F]">No description provided.</span>
                )}
              </div>
            </div>

            {instructions?.trim() && (
              <div>
                <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.8px] text-[#62645F]">
                  Special Instructions
                </p>
                <div className="min-h-[56px] w-full rounded-[10px] border border-[#DEDAD4] bg-[#F0EDE7] px-4 py-4 text-[14.5px] leading-[1.7] text-[#454945] whitespace-pre-wrap break-words sm:px-5">
                  {instructions}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Section 03 — Artwork Configuration */}
        {specs.length > 0 && (
          <section aria-labelledby="brief-config-heading" className="border-t border-[#DEDAD4] pt-6">
            <div className="flex items-center gap-2.5 text-[#103F38]">
              <SvgIcon size={20}>
                <line x1="21" x2="14" y1="4" y2="4" />
                <line x1="10" x2="3" y1="4" y2="4" />
                <line x1="21" x2="12" y1="12" y2="12" />
                <line x1="8" x2="3" y1="12" y2="12" />
                <line x1="21" x2="16" y1="20" y2="20" />
                <line x1="12" x2="3" y1="20" y2="20" />
                <line x1="14" x2="14" y1="2" y2="6" />
                <line x1="8" x2="8" y1="10" y2="14" />
                <line x1="16" x2="16" y1="18" y2="22" />
              </SvgIcon>
              <h3 id="brief-config-heading" className="font-serif text-[21px] font-medium leading-[1.3] text-[#171917] sm:text-[22px]">
                Artwork Configuration
              </h3>
            </div>
            <p className="mt-1 text-[13.5px] text-[#62645F]">
              Selected artwork specifications submitted by the client.
            </p>

            <dl className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 lg:gap-4">
              {specs.map((spec) => {
                const swatch = spec.key.toLowerCase().includes("glass") ? glassSwatchColor(spec.value) : null;
                return (
                  <div
                    key={spec.key}
                    className="flex min-h-[88px] w-full items-center gap-3 rounded-[10px] border border-[#DEDAD4] bg-[#FCFAF7] p-4"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[8px] bg-[#E9EDE6] text-[#103F38]">
                      <SpecIcon specKey={spec.key} value={spec.value} />
                    </div>
                    <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                      <dt className="text-[11px] font-medium uppercase tracking-[0.6px] text-[#62645F]">
                        {spec.label}
                      </dt>
                      <dd className="flex items-center gap-2 text-[15px] font-medium leading-[1.4] text-[#171917]">
                        {swatch && (
                          <span
                            className="inline-block h-3.5 w-3.5 shrink-0 rounded-[4px] border border-[#103F38]/15"
                            style={{ backgroundColor: swatch }}
                            aria-hidden
                          />
                        )}
                        <span className="break-words">{spec.value || "Not specified"}</span>
                      </dd>
                    </div>
                  </div>
                );
              })}
            </dl>

            {/* Section 04 — Conditional Configuration Review Notice */}
            {reviewNotice && (
              <div
                role="note"
                className="mt-4 flex items-start gap-3 rounded-[10px] border border-[#DCCBA7] bg-[#F6EFE1] p-4"
              >
                <div className="mt-0.5 shrink-0 text-[#806331]">
                  <SvgIcon size={22}>
                    <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
                    <path d="M12 9v4" />
                    <path d="M12 17h.01" />
                  </SvgIcon>
                </div>
                <div className="min-w-0">
                  <p className="text-[13.5px] font-semibold text-[#695025]">Configuration requires review</p>
                  <p className="mt-0.5 text-[13px] leading-[1.6] text-[#695025]">{reviewNotice}</p>
                </div>
              </div>
            )}
          </section>
        )}

        {/* Section 05 — Client & Delivery Information */}
        <section aria-labelledby="brief-client-heading" className="border-t border-[#DEDAD4] pt-6">
          <div className="flex items-center gap-2.5 text-[#103F38]">
            <SvgIcon size={20}>
              <path d="M18 21a8 8 0 0 0-16 0" />
              <circle cx="10" cy="8" r="5" />
              <path d="M22 20c0-3.37-2-6.5-4-8a5 5 0 0 0-.45-8.3" />
            </SvgIcon>
            <h3 id="brief-client-heading" className="font-serif text-[21px] font-medium leading-[1.3] text-[#171917] sm:text-[22px]">
              Client &amp; Delivery Information
            </h3>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            {/* Client Information Card */}
            <div className="flex flex-col gap-3.5 rounded-[10px] border border-[#DEDAD4] bg-[#FCFAF7] p-5">
              <div className="flex items-center gap-2 text-[#103F38]">
                <SvgIcon size={18}>
                  <circle cx="12" cy="8" r="5" />
                  <path d="M20 21a8 8 0 0 0-16 0" />
                </SvgIcon>
                <h4 className="text-[12px] font-semibold uppercase tracking-[0.8px]">Client Information</h4>
              </div>

              <div className="space-y-3 border-t border-[#DEDAD4]/70 pt-3">
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-[0.5px] text-[#62645F]">Full Name</p>
                  <p className="mt-1 text-[15px] font-medium text-[#171917]">
                    {fullName || <span className="font-normal text-[#62645F]">Not specified</span>}
                  </p>
                </div>

                <div>
                  <p className="text-[11px] font-medium uppercase tracking-[0.5px] text-[#62645F]">Email Address</p>
                  {email ? (
                    <div className="mt-1 flex items-center justify-between gap-2">
                      <a
                        href={`mailto:${email}`}
                        className="inline-flex min-w-0 items-center gap-1.5 text-[14px] font-medium text-[#103F38] hover:underline"
                        style={{ overflowWrap: "anywhere" }}
                      >
                        <SvgIcon size={16} className="shrink-0">
                          <rect width="20" height="16" x="2" y="4" rx="2" />
                          <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                        </SvgIcon>
                        <span>{email}</span>
                      </a>
                      <button
                        type="button"
                        onClick={handleCopyEmail}
                        aria-label="Copy client email address"
                        title={copied ? "Copied" : "Copy email"}
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[8px] border border-[#DEDAD4] bg-[#FAF7F3] text-[#103F38] transition hover:border-[#103F38]"
                      >
                        <SvgIcon size={16}>
                          <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
                          <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
                        </SvgIcon>
                      </button>
                    </div>
                  ) : (
                    <p className="mt-1 text-[14px] text-[#62645F]">Not specified</p>
                  )}
                </div>

                {phone && (
                  <div>
                    <p className="text-[11px] font-medium uppercase tracking-[0.5px] text-[#62645F]">Phone Number</p>
                    <p className="mt-1 text-[14.5px] font-medium text-[#171917]">{phone}</p>
                  </div>
                )}
              </div>
            </div>

            {/* Delivery Address Card */}
            <div className="flex flex-col gap-3.5 rounded-[10px] border border-[#DEDAD4] bg-[#FCFAF7] p-5">
              <div className="flex items-center gap-2 text-[#103F38]">
                <SvgIcon size={18}>
                  <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                  <circle cx="12" cy="10" r="3" />
                </SvgIcon>
                <h4 className="text-[12px] font-semibold uppercase tracking-[0.8px]">Delivery Address</h4>
              </div>

              <div className="border-t border-[#DEDAD4]/70 pt-3">
                {addressLines.length > 0 ? (
                  <address className="not-italic text-[14.5px] leading-[1.7] text-[#454945]">
                    {addressLines.map((line, i) => (
                      <div key={i}>{line}</div>
                    ))}
                  </address>
                ) : (
                  <p className="text-[14px] text-[#62645F]">Address not provided.</p>
                )}

                {deliveryNotes && (
                  <div className="mt-4 rounded-[8px] bg-[#F0EDE7] p-3.5">
                    <p className="mb-1 text-[11px] font-medium uppercase tracking-[0.6px] text-[#62645F]">
                      Delivery Notes
                    </p>
                    <p className="text-[13px] leading-[1.65] text-[#454945] whitespace-pre-wrap">{deliveryNotes}</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Reference Files (when present) */}
        {uploads.length > 0 && (
          <section aria-labelledby="brief-files-heading" className="border-t border-[#DEDAD4] pt-6">
            <div className="flex items-center gap-2.5 text-[#103F38]">
              <SvgIcon size={20}>
                <path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48" />
              </SvgIcon>
              <h3 id="brief-files-heading" className="font-serif text-[21px] font-medium leading-[1.3] text-[#171917] sm:text-[22px]">
                Reference Files
              </h3>
            </div>

            <ul className="mt-4 space-y-2.5">
              {uploads.map((file) => {
                const href = `/api/commissions/${commissionId}/files/${file.id}`;
                const sizeText = formatFileSize(file.size);
                return (
                  <li
                    key={file.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-[#DEDAD4] bg-[#FCFAF7] p-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[14px] font-medium text-[#171917]">{file.originalName}</p>
                      <p className="text-[12px] text-[#62645F]">
                        {[file.mimeType, sizeText].filter(Boolean).join(" · ")}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <a
                        href={href}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex min-h-[38px] items-center rounded-[8px] border border-[#DEDAD4] bg-[#FAF7F3] px-3 text-[13px] font-medium text-[#103F38] transition hover:border-[#103F38]"
                      >
                        View
                      </a>
                      <a
                        href={href}
                        download={file.originalName}
                        className="inline-flex min-h-[38px] items-center rounded-[8px] bg-[#103F38] px-3 text-[13px] font-medium text-white transition hover:bg-[#185349]"
                      >
                        Download
                      </a>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </div>
    </section>
  );
}
