/** Bump when a cached immutable asset is replaced in place. */
export const MEDIA_ASSET_VERSION = "20261222";

const RESPONSIVE_WIDTHS = [480, 960, 1440] as const;

/** Public media URLs always prefer .webp for catalogue/archive image keys. */
export function mediaUrl(storageKey: string) {
  const optimized = storageKey.replace(/\.(jpe?g|png)$/i, ".webp");
  const parts = optimized.split("/").filter(Boolean).map((part) => encodeURIComponent(part));
  return `/media/${parts.join("/")}?v=${MEDIA_ASSET_VERSION}`;
}

export function mediaSrcSet(src: string | null | undefined) {
  if (!src) return undefined;
  const [path, query = ""] = src.split("?");
  if (!path.startsWith("/media/archive/") && !path.startsWith("/videos/")) return undefined;
  if (!/\.(webp|jpe?g|png)$/i.test(path)) return undefined;
  return RESPONSIVE_WIDTHS.map((width) => `${path}?w=${width}${query ? `&${query}` : ""} ${width}w`).join(", ");
}

export function mediaSizes(kind: "card" | "hero" | "gallery" | "logo" = "card") {
  if (kind === "logo") return "200px";
  if (kind === "hero") return "100vw";
  if (kind === "gallery") return "(max-width: 900px) 100vw, 58vw";
  return "(max-width: 640px) 100vw, (max-width: 1100px) 50vw, 33vw";
}
