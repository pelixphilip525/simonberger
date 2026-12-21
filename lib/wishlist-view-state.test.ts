import { describe, expect, it } from "vitest";
import { resolveWishlistViewState } from "./wishlist-view-state";

describe("resolveWishlistViewState", () => {
  it("shows empty immediately once session and wishes are known", () => {
    expect(
      resolveWishlistViewState({
        sessionReady: true,
        wishesReady: true,
        wishCount: 0,
        productCount: 0,
        failed: false,
      }),
    ).toBe("empty");
  });

  it("keeps loading while session or wishes are unresolved", () => {
    expect(
      resolveWishlistViewState({
        sessionReady: false,
        wishesReady: false,
        wishCount: 0,
        productCount: 0,
        failed: false,
      }),
    ).toBe("loading");
  });

  it("preserves previously loaded artwork while a refresh is in flight", () => {
    expect(
      resolveWishlistViewState({
        sessionReady: true,
        wishesReady: true,
        wishCount: 3,
        productCount: 3,
        failed: false,
      }),
    ).toBe("ready");
  });

  it("shows an error only when artwork could not be loaded", () => {
    expect(
      resolveWishlistViewState({
        sessionReady: true,
        wishesReady: true,
        wishCount: 2,
        productCount: 0,
        failed: true,
      }),
    ).toBe("error");
  });
});
