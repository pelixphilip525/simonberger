import Link from "next/link";
import { cn } from "@/lib/utils";

const styles = {
  primary: "bg-teal text-white hover:bg-teal-2",
  outline: "border border-ink/30 bg-transparent text-ink hover:border-teal hover:text-teal",
  ghost: "bg-transparent text-ink hover:text-teal",
  light: "border border-white/40 bg-transparent text-white hover:bg-white/10",
  danger: "border border-red-800/30 text-red-900 hover:bg-red-50",
};

type Variant = keyof typeof styles;

const sizes = {
  md: "px-5 py-3 text-[14px]",
  lg: "px-7 py-4 text-[16px]",
};

export function Button({
  href,
  variant = "primary",
  size = "md",
  className,
  children,
  loading,
  ...props
}: {
  href?: string;
  variant?: Variant;
  size?: keyof typeof sizes;
  className?: string;
  children: React.ReactNode;
  loading?: boolean;
} & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "children">) {
  const classNames = cn(
    "inline-flex items-center justify-center gap-2 tracking-wide transition disabled:cursor-not-allowed disabled:opacity-50",
    sizes[size],
    styles[variant],
    className,
  );
  if (href) {
    return (
      <Link href={href} prefetch={false} className={classNames} onClick={props.onClick as React.MouseEventHandler<HTMLAnchorElement> | undefined}>
        {children}
      </Link>
    );
  }
  return (
    <button className={classNames} disabled={loading || props.disabled} aria-busy={loading} {...props}>
      {loading ? "Please wait" : children}
    </button>
  );
}

export function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {children}
      {hint && !error && <span className="mt-1 block text-xs text-stone">{hint}</span>}
      {error && <span className="mt-1 block text-xs text-red-800">{error}</span>}
    </label>
  );
}

export function SectionHeading({
  kicker,
  title,
  action,
}: {
  kicker?: string;
  title: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-col gap-4 transition-[gap,flex-direction] duration-300 md:flex-row md:items-end md:justify-between md:gap-6">
      <div>
        {kicker && <p className="mb-2 text-[11px] uppercase tracking-[0.22em] text-stone">{kicker}</p>}
        <h2 className="font-serif text-[clamp(2rem,1.4rem+2vw,3rem)] leading-none text-ink">{title}</h2>
      </div>
      {action}
    </div>
  );
}

export function PageHero({ kicker, title, text }: { kicker?: string; title: string; text?: string }) {
  return (
    <header className="page-hero">
      {kicker ? (
        <p className="page-hero__kicker">
          <span>{kicker}</span>
          <span className="page-hero__rule" aria-hidden />
        </p>
      ) : null}
      <h1 className="page-hero__title">{title}</h1>
      {text ? <p className="page-hero__text">{text}</p> : null}
    </header>
  );
}

export function EmptyState({ title, text, href, action }: { title: string; text: string; href?: string; action?: string }) {
  return (
    <div className="border border-line bg-white px-6 py-16 text-center">
      <h2 className="font-serif text-3xl">{title}</h2>
      <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-stone">{text}</p>
      {href && action && (
        <div className="mt-6">
          <Button href={href}>{action}</Button>
        </div>
      )}
    </div>
  );
}
