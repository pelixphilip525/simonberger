/**
 * Shipping calculator for crates leaving the studio in Switzerland.
 * Prices are in integer USD cents. Zones are based on destination country.
 */

export type ShippingZone = "domestic" | "europe" | "north_america" | "asia_pacific" | "rest_of_world";

export type ShippingParcel = {
  weightKg?: number | null;
  widthCm?: number | null;
  heightCm?: number | null;
  depthCm?: number | null;
  quantity?: number;
};

export type ShippingQuote = {
  zone: ShippingZone;
  zoneLabel: string;
  origin: "Switzerland";
  destinationCountry: string;
  baseCents: number;
  weightSurchargeCents: number;
  crateSurchargeCents: number;
  shippingCents: number;
  estimatedWeightKg: number;
  label: string;
};

/** Neighbours and nearby European destinations. */
const EUROPE = new Set([
  "AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU", "IS", "IE",
  "IT", "LV", "LI", "LT", "LU", "MT", "MC", "NL", "NO", "PL", "PT", "RO", "SM", "SK", "SI",
  "ES", "SE", "GB", "VA", "AD", "AL", "BA", "BY", "MD", "ME", "MK", "RS", "UA", "XK",
]);

const NORTH_AMERICA = new Set(["US", "CA", "MX"]);

const ASIA_PACIFIC = new Set([
  "JP", "KR", "CN", "TW", "HK", "SG", "MY", "TH", "VN", "PH", "ID", "IN", "AU", "NZ",
  "AE", "SA", "QA", "KW", "BH", "OM", "IL", "TR",
]);

/** Base crate freight from Switzerland by zone (USD cents). */
const ZONE_BASE_CENTS: Record<ShippingZone, number> = {
  domestic: 18_000, // $180
  europe: 45_000, // $450
  north_america: 95_000, // $950
  asia_pacific: 110_000, // $1,100
  rest_of_world: 135_000, // $1,350
};

const ZONE_LABEL: Record<ShippingZone, string> = {
  domestic: "Switzerland (studio collection / domestic freight)",
  europe: "Europe",
  north_america: "North America",
  asia_pacific: "Asia-Pacific & Middle East",
  rest_of_world: "Rest of world",
};

/** Extra per kg above the included allowance (USD cents). */
const PER_KG_SURCHARGE: Record<ShippingZone, number> = {
  domestic: 400,
  europe: 900,
  north_america: 1_400,
  asia_pacific: 1_600,
  rest_of_world: 1_800,
};

/** Weight included in the base rate before surcharge. */
const INCLUDED_KG: Record<ShippingZone, number> = {
  domestic: 15,
  europe: 25,
  north_america: 30,
  asia_pacific: 30,
  rest_of_world: 30,
};

export function shippingZoneForCountry(countryCode: string): ShippingZone {
  const code = countryCode.trim().toUpperCase();
  if (!code) return "rest_of_world";
  if (code === "CH") return "domestic";
  if (EUROPE.has(code)) return "europe";
  if (NORTH_AMERICA.has(code)) return "north_america";
  if (ASIA_PACIFIC.has(code)) return "asia_pacific";
  return "rest_of_world";
}

/** Estimate crate weight when the catalogue has no explicit weight. */
export function estimateParcelWeightKg(parcel: ShippingParcel): number {
  if (parcel.weightKg != null && parcel.weightKg > 0) {
    return parcel.weightKg * Math.max(1, parcel.quantity || 1);
  }
  const w = parcel.widthCm || 0;
  const h = parcel.heightCm || 0;
  const d = parcel.depthCm || 8;
  if (w > 0 && h > 0) {
    // Rough glass-crate density: volume (m³) × 180 kg/m³, floor at 12 kg.
    const volumeM3 = (w * h * Math.max(d, 5)) / 1_000_000;
    const estimated = Math.max(12, volumeM3 * 180);
    return estimated * Math.max(1, parcel.quantity || 1);
  }
  return 25 * Math.max(1, parcel.quantity || 1);
}

function crateSurchargeCents(parcel: ShippingParcel, zone: ShippingZone): number {
  const w = parcel.widthCm || 0;
  const h = parcel.heightCm || 0;
  const longest = Math.max(w, h, parcel.depthCm || 0);
  if (longest <= 0) return 0;
  // Oversize glass panels need reinforced crates.
  if (longest > 150) return zone === "domestic" ? 25_000 : 55_000;
  if (longest > 100) return zone === "domestic" ? 12_000 : 28_000;
  return 0;
}

export function calculateShippingFromSwitzerland(
  countryCode: string,
  parcels: ShippingParcel[],
): ShippingQuote {
  const destinationCountry = countryCode.trim().toUpperCase();
  if (!destinationCountry || destinationCountry.length !== 2) {
    throw new Error("Choose a destination country to calculate shipping.");
  }

  const zone = shippingZoneForCountry(destinationCountry);
  const list = parcels.length > 0 ? parcels : [{}];
  const estimatedWeightKg = list.reduce((sum, parcel) => sum + estimateParcelWeightKg(parcel), 0);
  const baseCents = ZONE_BASE_CENTS[zone] * Math.max(1, list.length > 1 ? 1 : 1);
  // Multi-parcel: add 40% of base for each extra crate.
  const multiParcelCents = list.length > 1 ? Math.round(ZONE_BASE_CENTS[zone] * 0.4 * (list.length - 1)) : 0;
  const included = INCLUDED_KG[zone];
  const excessKg = Math.max(0, estimatedWeightKg - included);
  const weightSurchargeCents = Math.round(excessKg * PER_KG_SURCHARGE[zone]);
  const crateSurcharge = list.reduce((sum, parcel) => sum + crateSurchargeCents(parcel, zone), 0);
  const shippingCents = baseCents + multiParcelCents + weightSurchargeCents + crateSurcharge;

  return {
    zone,
    zoneLabel: ZONE_LABEL[zone],
    origin: "Switzerland",
    destinationCountry,
    baseCents: baseCents + multiParcelCents,
    weightSurchargeCents,
    crateSurchargeCents: crateSurcharge,
    shippingCents,
    estimatedWeightKg: Math.round(estimatedWeightKg * 10) / 10,
    label: `Crated freight from Switzerland · ${ZONE_LABEL[zone]}`,
  };
}

/** Mid-point payable for a commission estimate range (rounded up to the nearest $100). */
export function payableFromEstimateRange(minCents: number | null, maxCents: number | null): number | null {
  if (minCents == null || maxCents == null) return null;
  if (minCents <= 0 && maxCents <= 0) return null;
  const mid = Math.round((minCents + maxCents) / 2);
  const step = 10_000; // $100
  return Math.ceil(mid / step) * step;
}
