import { cache } from "react";
import { prisma } from "@/lib/db";

export type BrandSettings = {
  monogram: string;
  name: string;
  studio: string;
  legalName: string;
};

export type ContactSettings = {
  email: string;
  phone: string;
  address: string;
  hours: string;
};

export type SocialSettings = {
  instagram: string;
  youtube: string;
  facebook: string;
  linkedin: string;
};

export type HomepageSettings = {
  heroTitle: string;
  heroText: string;
  processTitle: string;
  processText: string;
  commissionTitle: string;
  commissionText: string;
  newsletterText: string;
  artistText: string;
  footerText: string;
};

export type AboutSettings = {
  title: string;
  body: string;
};

export type Settings = {
  brand: BrandSettings;
  contact: ContactSettings;
  social: SocialSettings;
  homepage: HomepageSettings;
  about: AboutSettings;
  policies: Record<string, string>;
  commissions: { chargeRateCard: boolean };
};

export const defaultSettings: Settings = {
  brand: {
    monogram: "S.B.",
    name: "Simon Berger",
    studio: "Studio",
    legalName: "Simon Berger Studio",
  },
  contact: { email: "", phone: "", address: "", hours: "" },
  social: { instagram: "", youtube: "", facebook: "", linkedin: "" },
  homepage: {
    heroTitle: "Glass, Transformed\ninto Portraiture.",
    heroText:
      "Contemporary glass artworks and commissions by Simon Berger, where controlled impact and light reveal remarkable faces and forms.",
    processTitle: "From Impact to Image",
    processText:
      "The image is not painted onto the glass. It is drawn into it. Controlled strikes place fractures where a line, a shadow, or a highlight must fall. Seen up close, the pane is a field of cracks. From a step back, those cracks resolve into a face or a figure. Light does the rest of the drawing.",
    commissionTitle: "Your Portrait in Glass",
    commissionText: "Commission a unique artwork inspired by your photograph, story, or creative vision.",
    newsletterText: "New artworks, exhibition news, and commission openings. A few letters a year.",
    artistText:
      "Simon Berger makes portraits by striking glass. The hammer is the drawing instrument. Each mark is a fracture, and the fractures, held in the light, become a likeness.",
    footerText: "Contemporary glass portraits and sculptures, formed by controlled impact.",
  },
  about: {
    title: "About the Artist",
    body: "Simon Berger makes portraits by striking glass. The hammer is a sculptural tool. Close in, the pane is a network of fractures. From a step back, the same marks resolve into a face or a form. Light completes the image.\n\nThe works, process photographs, exhibitions, and projects on this site come from the studio image archive. Measurements are shown only where that archive records them. A work is offered for sale only when the studio has published a price and confirmed that it is available.",
  },
  policies: {},
  commissions: { chargeRateCard: false },
};

function merge<T>(base: T, value: unknown): T {
  if (!value || typeof value !== "object" || Array.isArray(value)) return base;
  return { ...(base as object), ...(value as object) } as T;
}

let cachedSettings: { value: Settings; expiresAt: number } | null = null;
const SETTINGS_TTL_MS = 60_000;

async function fetchSettingsRows() {
  try {
    return await prisma.siteSetting.findMany();
  } catch {
    await new Promise((resolve) => setTimeout(resolve, 250));
    return await prisma.siteSetting.findMany();
  }
}

export const getSettings = cache(async (): Promise<Settings> => {
  if (cachedSettings && cachedSettings.expiresAt > Date.now()) {
    return cachedSettings.value;
  }

  try {
    const rows = await fetchSettingsRows();
    const map = new Map(rows.map((row) => [row.key, row.value]));
    const value: Settings = {
      brand: merge(defaultSettings.brand, map.get("brand")),
      contact: merge(defaultSettings.contact, map.get("contact")),
      social: merge(defaultSettings.social, map.get("social")),
      homepage: merge(defaultSettings.homepage, map.get("homepage")),
      about: merge(defaultSettings.about, map.get("about")),
      policies: merge(defaultSettings.policies, map.get("policies")),
      commissions: merge(defaultSettings.commissions, map.get("commissions")),
    };
    cachedSettings = { value, expiresAt: Date.now() + SETTINGS_TTL_MS };
    return value;
  } catch {
    console.warn("SiteSetting query timed out; using cached/default settings.");
    return cachedSettings?.value ?? defaultSettings;
  }
});

export async function saveSetting<K extends keyof Settings>(key: K, value: Settings[K]) {
  await prisma.siteSetting.upsert({
    where: { key },
    create: { key, value },
    update: { value },
  });
  cachedSettings = null;
}
