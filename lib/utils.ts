export function cn(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(" ");
}

export function cleanText(input: string, max: number) {
  return input.replace(/\u0000/g, "").replace(/\r/g, "").trim().slice(0, max);
}

export function formatUsd(cents: number | null | undefined) {
  if (cents == null) return "Price on request";
  const whole = cents % 100 === 0;
  const amount = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: whole ? 0 : 2,
  }).format(cents / 100);
  return amount;
}

export function dollarsToCents(input: string): number | null {
  const t = input.trim().replace(/[$,\s]/g, "");
  if (!t) return null;
  if (!/^\d+(\.\d{1,2})?$/.test(t)) {
    throw new Error("Enter a USD amount with up to two decimal places.");
  }
  const [dollars, fraction = ""] = t.split(".");
  const cents = Number(dollars) * 100 + Number(fraction.padEnd(2, "0"));
  if (!Number.isSafeInteger(cents) || cents > 2_000_000_000) {
    throw new Error("That amount is too large to store.");
  }
  return cents;
}

export function formatDimensions(item: {
  widthCm?: number | null;
  heightCm?: number | null;
  depthCm?: number | null;
}) {
  const parts = [item.widthCm, item.heightCm, item.depthCm].filter((n): n is number => n != null);
  if (!parts.length) return null;
  const text = parts.map((n) => (Number.isInteger(n) ? String(n) : String(n))).join(" × ");
  return `${text} cm`;
}

export function formatWhen(value: Date | string, withTime = false) {
  const date = new Date(value);
  const base: Intl.DateTimeFormatOptions = {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  };
  if (withTime) {
    base.hour = "2-digit";
    base.minute = "2-digit";
    base.hourCycle = "h23";
  }
  return `${new Intl.DateTimeFormat("en-GB", base).format(date)}${withTime ? " UTC" : ""}`;
}

export function referenceCode(prefix: string) {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  let body = "";
  for (const byte of bytes) body += alphabet[byte % alphabet.length];
  const year = new Date().getFullYear().toString().slice(2);
  return `${prefix}-${year}-${body}`;
}

export function shortAddress(address: string) {
  if (address.length < 12) return address;
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}

export function slugify(input: string) {
  return input
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 80);
}

export function clientIp(headers: Headers) {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "local";
  return headers.get("x-real-ip") || "local";
}

export function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  const host = request.headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export function jsonError(message: string, status = 400) {
  return Response.json({ error: message }, { status });
}

/** Listed catalogue price exists and the work is not sold/archived. */
export function hasListedPrice(product: {
  availability: string;
  priceCents: number | null;
}) {
  if (product.availability === "SOLD" || product.availability === "ARCHIVED") return false;
  if (product.priceCents == null || product.priceCents <= 0) return false;
  return product.availability === "AVAILABLE" || product.availability === "ON_REQUEST";
}

export function isPurchasable(product: {
  availability: string;
  priceCents: number | null;
  reservedUntil?: Date | string | null;
}) {
  // Ready-made works with a listed price can be bought immediately.
  // Reservations / unpaid holds are not used for the purchase CTA.
  return hasListedPrice(product);
}

export const ORDER_STEPS = [
  ["RECEIVED", "Order Received"],
  ["PAYMENT_CONFIRMED", "Payment Confirmed"],
  ["DESIGN_PREPARATION", "Design Preparation"],
  ["PRODUCTION", "Artwork Production"],
  ["INSPECTION", "Quality Inspection"],
  ["DISPATCHED", "Dispatched"],
  ["DELIVERED", "Delivered"],
] as const;

export function statusLabel(status: string) {
  if (status === "SUBMITTED" || status === "IN_REVIEW") return "Order Received";
  if (status === "QUOTED") return "Quote Issued";
  if (status === "DRAFT") return "Draft";
  if (status === "CANCELLED") return "Cancelled";
  return ORDER_STEPS.find(([key]) => key === status)?.[1] ?? status.replaceAll("_", " ");
}
