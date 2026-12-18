import { readdirSync } from "fs";
import path from "path";
import { mediaUrl, preferWebpFilenames } from "@/lib/files";

export type ArchiveImage = {
  src: string;
  file: string;
  credit: string | null;
  alt: string;
};

export type ArchiveEntry = {
  slug: string;
  title: string;
  kind: "exhibition" | "public" | "architectural";
  year: string | null;
  credit: string | null;
  note: string;
  images: ArchiveImage[];
};

const EXHIBITION_GROUPS: { slug: string; title: string; test: RegExp }[] = [
  { slug: "saatchi-gallery-london", title: "Saatchi Gallery, London", test: /Saatchi/i },
  { slug: "vitromusee-romont", title: "Vitromusée Romont", test: /Vitromusee/i },
  { slug: "shattering-beauty-murano", title: "Shattering Beauty, Murano", test: /Shattering-Beauty-Murano/i },
  { slug: "doors-of-perception-sansepolcro", title: "Doors of Perception, Sansepolcro", test: /Doors-of-Perception/i },
  { slug: "glasstress-venice", title: "Glasstress, Venice", test: /Glasstress/i },
  { slug: "metamorphosis-casarsa", title: "Metamorphosis, Casarsa", test: /Metamorphosis-Casarsa/i },
  { slug: "a-matter-of-metamorphosis", title: "A Matter of Metamorphosis, Casarsa della Delizia, 2025", test: /Matter\+of\+Metamorphosis/i },
  { slug: "national-gallery-sarajevo", title: "National Gallery of Bosnia and Herzegovina, Sarajevo", test: /Sarajevo/i },
  { slug: "carte-blanche-hangzhou", title: "Carte Blanche, Hangzhou", test: /Hangzhou/i },
  { slug: "museo-de-arte-moderno-santo-domingo", title: "Museo de Arte Moderno, Santo Domingo", test: /Santo\+Domingo/i },
  { slug: "the-sublime-nature-of-being-dubai", title: "The Sublime Nature of Being, Dubai, 2025", test: /Sublime\+Nature/i },
];

const PUBLIC_TITLES: { test: RegExp; title: string; year?: string }[] = [
  { test: /first-mural-2019/i, title: "First mural", year: "2019" },
  { test: /WeAreUnbreakable/i, title: "We Are Unbreakable, Beit Beirut", year: "2021" },
  { test: /Kamala-Harris/i, title: "Kamala Harris, Lincoln Memorial, Washington", year: "2022" },
  { test: /morphogenesis/i, title: "Morphogenesis, Sculpture Garden Biennale, Geneva" },
  { test: /Tosca/i, title: "Tosca, Opéra Comique, Paris", year: "2023" },
  { test: /subway-car/i, title: "Subway car, Wynwood Walls", year: "2024" },
  { test: /Antoine-Alleno/i, title: "Fondation Antoine Alléno, Paris", year: "2025" },
  { test: /Parov-Stelar/i, title: "Parov Stelar, Linz" },
];

const ARCHITECTURE_TITLES: { test: RegExp; title: string; year?: string }[] = [
  { test: /espoir/i, title: "L'Espoir, Street Art Fest, Grenoble", year: "2022" },
  { test: /Lebe-deinen-Traum/i, title: "Lebe deinen Traum, Herzogenbuchsee", year: "2024" },
  { test: /Villa-K-Corsica/i, title: "Villa K, Corsica", year: "2024" },
  { test: /Bedouin-Paris/i, title: "Bedouin, Paris", year: "2025" },
  { test: /Four-Icons/i, title: "Four Icons, St. Regis, Venice", year: "2025" },
  { test: /eiger/i, title: "Eiger, Mönch, Jungfrau, Valais", year: "2026" },
];

function list(folder: string) {
  const dir = path.join(process.cwd(), "images", folder);
  return preferWebpFilenames(readdirSync(dir).filter((file) => /\.(jpe?g|png|webp)$/i.test(file)));
}

export function creditFromFilename(file: string) {
  if (/Artstuebli/i.test(file)) return "Artstuebli";
  if (/Martha-Cooper/i.test(file)) return "Martha Cooper";
  const mark = file.lastIndexOf("©");
  if (mark < 0) return null;
  let rest = file.slice(mark + 1).replace(/\.[a-z0-9.]+$/i, "");
  rest = rest.replace(/[_\s-]*web\d*$/i, "");
  rest = rest.replace(/[+_\s-]*\d{2,4}(?:[+_\s-]*\(\d+\))?$/i, "");
  rest = rest.replace(/[+_-]+/g, " ").replace(/\s+/g, " ").trim();
  return rest || null;
}

function yearFrom(file: string, fallback?: string) {
  return fallback || file.match(/20\d{2}/)?.[0] || null;
}

function image(folder: string, file: string, title: string): ArchiveImage {
  const credit = creditFromFilename(file);
  return {
    src: mediaUrl(`archive/${folder}/${file}`),
    file,
    credit,
    alt: credit ? `${title}. Photograph: ${credit}` : title,
  };
}

function slugFromFile(prefix: string, file: string) {
  const base = file.replace(/\.[^.]+$/, "").replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").toLowerCase();
  return `${prefix}-${base}`.slice(0, 80);
}

let cache: ArchiveEntry[] | null = null;

export function getArchive(): ArchiveEntry[] {
  if (cache) return cache;
  const entries: ArchiveEntry[] = [];
  const exhibitionFiles = list("EXHIBITIONS");
  const used = new Set<string>();

  for (const group of EXHIBITION_GROUPS) {
    const files = exhibitionFiles.filter((file) => group.test.test(file));
    files.forEach((file) => used.add(file));
    if (!files.length) continue;
    const images = files.map((file) => image("EXHIBITIONS", file, group.title));
    const credits = [...new Set(images.map((item) => item.credit).filter(Boolean))] as string[];
    entries.push({
      slug: group.slug,
      title: group.title,
      kind: "exhibition",
      year: yearFrom(files.join(" ")),
      credit: credits.join(", ") || null,
      note: "Recorded from the studio exhibition archive.",
      images,
    });
  }

  const unnamed = exhibitionFiles.filter((file) => !used.has(file));
  if (unnamed.length) {
    const images = unnamed.map((file) => image("EXHIBITIONS", file, "Exhibition photograph"));
    entries.push({
      slug: "exhibition-photographs",
      title: "Exhibition photographs",
      kind: "exhibition",
      year: null,
      credit: [...new Set(images.map((item) => item.credit).filter(Boolean))].join(", ") || null,
      note: "These files do not name a venue. They are shown with the photograph credit only.",
      images,
    });
  }

  for (const file of list("PUBLIC")) {
    const known = PUBLIC_TITLES.find((item) => item.test.test(file));
    const title = known?.title || file.replace(/\.[^.]+$/, "").replace(/[_+-]+/g, " ");
    const photo = image("PUBLIC", file, title);
    entries.push({
      slug: slugFromFile("public", file),
      title,
      kind: "public",
      year: yearFrom(file, known?.year),
      credit: photo.credit,
      note: "Public project, titled from the studio archive filename.",
      images: [photo],
    });
  }

  for (const file of list("ARCHITECTURAL")) {
    const known = ARCHITECTURE_TITLES.find((item) => item.test.test(file));
    const title = known?.title || file.replace(/\.[^.]+$/, "").replace(/[_+-]+/g, " ");
    const photo = image("ARCHITECTURAL", file, title);
    entries.push({
      slug: slugFromFile("architectural", file),
      title,
      kind: "architectural",
      year: yearFrom(file, known?.year),
      credit: photo.credit,
      note: "Architectural project, titled from the studio archive filename.",
      images: [photo],
    });
  }

  cache = entries;
  return entries;
}

export function archiveBySlug(slug: string) {
  return getArchive().find((entry) => entry.slug === slug) || null;
}

export function processImages() {
  return list("PROCESS").map((file) => image("PROCESS", file, "Studio process"));
}

export function aboutImages() {
  return {
    portrait: image("ABOUT", "NOA_Simon-Berger_Portrait_©NOA-contemporary_001_web.webp", "Simon Berger"),
    materiality: image("ABOUT", "NOA_SB_BSMT_SAATCHI_Materiality_02_web.webp", "Working the glass"),
  };
}
