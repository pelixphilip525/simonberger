import Link from "next/link";
import { cn } from "@/lib/utils";

export type Tone = "neutral" | "teal" | "attention" | "success" | "danger" | "muted";

const toneStyles: Record<Tone, string> = {
  neutral: "bg-sand text-ink",
  teal: "bg-teal/10 text-teal",
  attention: "bg-amber-100 text-amber-900",
  success: "bg-emerald-100 text-emerald-900",
  danger: "bg-red-100 text-red-900",
  muted: "bg-line/60 text-stone",
};

export const btnPrimary =
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded bg-teal px-4 py-2.5 text-sm font-medium text-white transition hover:bg-teal-2 disabled:opacity-60";

export const btnSecondary =
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded border border-line bg-card px-4 py-2.5 text-sm text-ink transition hover:border-teal hover:text-teal";

export const tableClass = {
  wrap: "overflow-x-auto",
  table: "w-full text-left text-sm",
  head: "border-b border-line bg-sand/50 text-[11px] uppercase tracking-[0.14em] text-stone",
  th: "px-5 py-3 font-medium",
  row: "transition hover:bg-ivory/60",
  td: "px-5 py-3.5 align-middle",
};

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <header className="flex flex-col gap-5 border-b border-line pb-6 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0">
        {eyebrow && <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-teal">{eyebrow}</p>}
        <h1 className="mt-2 font-serif text-4xl leading-tight md:text-5xl">{title}</h1>
        {description && <p className="mt-3 max-w-2xl text-sm leading-relaxed text-stone">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}

export function Panel({
  title,
  description,
  action,
  children,
  padded = true,
  className,
}: {
  title?: string;
  description?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  padded?: boolean;
  className?: string;
}) {
  return (
    <section className={cn("border border-line bg-card", className)}>
      {(title || action) && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
          <div className="min-w-0">
            {title && <h2 className="font-serif text-xl">{title}</h2>}
            {description && <p className="mt-0.5 text-xs text-stone">{description}</p>}
          </div>
          {action}
        </div>
      )}
      <div className={padded ? "p-5" : undefined}>{children}</div>
    </section>
  );
}

export function Pill({
  tone = "neutral",
  children,
  className,
}: {
  tone?: Tone;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center whitespace-nowrap rounded-sm px-2 py-0.5 text-[11px] font-medium uppercase tracking-[0.06em]",
        toneStyles[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function Tabs({
  items,
}: {
  items: { label: string; href: string; count?: number; active: boolean }[];
}) {
  return (
    <div className="flex flex-wrap gap-1 overflow-x-auto border-b border-line">
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-current={item.active ? "page" : undefined}
          className={cn(
            "inline-flex items-center gap-2 whitespace-nowrap border-b-2 px-3 py-2.5 text-sm transition",
            item.active ? "border-teal font-medium text-teal" : "border-transparent text-stone hover:text-ink",
          )}
        >
          {item.label}
          {item.count != null && (
            <span
              className={cn(
                "rounded-sm px-1.5 text-[11px] tabular-nums",
                item.active ? "bg-teal text-white" : "bg-sand text-stone",
              )}
            >
              {item.count}
            </span>
          )}
        </Link>
      ))}
    </div>
  );
}

export function StatCard({
  label,
  value,
  href,
  hint,
  attention = false,
}: {
  label: string;
  value: number;
  href?: string;
  hint?: string;
  attention?: boolean;
}) {
  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-stone">{label}</p>
        {attention && <span className="mt-0.5 h-2 w-2 shrink-0 rounded-full bg-amber-500" aria-label="Needs attention" />}
      </div>
      <p className="mt-3 font-serif text-4xl tabular-nums">{value}</p>
      {hint && <p className="mt-2 text-xs text-stone">{hint}</p>}
    </>
  );
  const className = cn("block border bg-card p-5", attention ? "border-amber-300" : "border-line", href && "transition hover:border-teal");
  return href ? (
    <Link href={href} className={className}>
      {body}
    </Link>
  ) : (
    <div className={className}>{body}</div>
  );
}

export function EmptyState({ title, text }: { title: string; text?: string }) {
  return (
    <div className="px-5 py-10 text-center">
      <p className="font-serif text-xl">{title}</p>
      {text && <p className="mt-1 text-sm text-stone">{text}</p>}
    </div>
  );
}

/** "PAYMENT_CONFIRMED" -> "Payment confirmed" */
export function humanize(value: string) {
  const text = value.replaceAll("_", " ").toLowerCase();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function paymentTone(status: string): Tone {
  if (/PAID|CONFIRM|COMPLETE/.test(status)) return "success";
  if (/UNPAID|PENDING|AWAIT|LATE/.test(status)) return "attention";
  if (/FAIL|REFUND|EXPIR/.test(status)) return "danger";
  return "neutral";
}

export function callChannelLabel(channel: string) {
  if (channel === "PHONE") return "Phone call";
  if (channel === "WHATSAPP") return "WhatsApp";
  return "Video call";
}
