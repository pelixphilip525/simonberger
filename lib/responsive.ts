/** Shared delay before responsive layout / design tokens update after resize. */
export const RESPONSIVE_DELAY_MS = 300;

export type ResponsiveTokens = Record<string, string>;

const BASE: ResponsiveTokens = {
  "--header-h": "72px",
  "--page-pad-x": "1rem",
  "--section-y": "3rem",
  "--logo-h": "2.25rem",
  "--logo-max-w": "5.5rem",
  "--icon-box": "2.75rem",
  "--icon-glyph": "1.25rem",
  "--nav-font": "0.875rem",
  "--cta-pad-x": "1rem",
  "--cta-pad-y": "0.75rem",
  "--cta-font": "0.8125rem",
  "--grid-gap": "1rem",
};

/** Mirror of the design-token media queries in globals.css (mobile-first cascade). */
export function tokensForWidth(width: number): ResponsiveTokens {
  const t: ResponsiveTokens = { ...BASE };

  if (width <= 374) {
    t["--logo-h"] = "2.75rem";
    t["--logo-max-w"] = "7rem";
  }

  if (width >= 375 && width <= 425) {
    t["--icon-box"] = "2.25rem";
  }

  if (width >= 480) {
    t["--page-pad-x"] = "1.25rem";
    if (width > 374) t["--logo-max-w"] = "6rem";
  }

  if (width >= 768) {
    t["--header-h"] = "76px";
    t["--page-pad-x"] = "1.5rem";
    t["--section-y"] = "4.5rem";
    t["--logo-h"] = "2.5rem";
    t["--logo-max-w"] = "6.75rem";
    t["--grid-gap"] = "1.25rem";
  }

  if (width >= 1024) {
    t["--page-pad-x"] = "2rem";
    t["--section-y"] = "5.5rem";
    t["--grid-gap"] = "1.5rem";
  }

  if (width >= 1200) {
    t["--header-h"] = "88px";
    t["--page-pad-x"] = "2.5rem";
    t["--logo-h"] = "3.25rem";
    t["--logo-max-w"] = "11.25rem";
    t["--icon-box"] = "2.75rem";
    t["--icon-glyph"] = "1.375rem";
    t["--nav-font"] = "0.9375rem";
    t["--cta-pad-x"] = "1.25rem";
    t["--cta-pad-y"] = "0.85rem";
    t["--cta-font"] = "0.9375rem";
  }

  if (width >= 1440) {
    t["--page-pad-x"] = "3.5rem";
    t["--section-y"] = "7rem";
    t["--logo-max-w"] = "12.5rem";
    t["--nav-font"] = "1rem";
    t["--cta-pad-x"] = "1.35rem";
    t["--cta-pad-y"] = "0.9rem";
    t["--grid-gap"] = "2rem";
  }

  return t;
}

export function applyResponsiveTokens(width: number) {
  const root = document.documentElement;
  const tokens = tokensForWidth(width);
  for (const [key, value] of Object.entries(tokens)) {
    root.style.setProperty(key, value);
  }
  root.dataset.bp =
    width < 480 ? "mobile" : width < 768 ? "phablet" : width < 1024 ? "tablet" : width < 1200 ? "lap" : width < 1440 ? "nav" : "desk";
  root.dataset.responsive = "js";
}
