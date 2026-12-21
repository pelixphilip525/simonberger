export type WishlistViewState = "loading" | "empty" | "error" | "ready";

export function resolveWishlistViewState(input: {
  sessionReady: boolean;
  wishesReady: boolean;
  wishCount: number;
  productCount: number;
  failed: boolean;
}): WishlistViewState {
  if (!input.sessionReady || !input.wishesReady) return "loading";
  if (input.wishCount === 0) return "empty";
  if (input.productCount > 0) return "ready";
  if (input.failed) return "error";
  return "loading";
}
