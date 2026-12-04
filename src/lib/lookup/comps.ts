/**
 * Picks comparable sales out of one cached RentCast result, in our own code,
 * so changing the home's size, beds or baths never costs another request.
 * Pure: runs in the browser and in tests. No imports outside this folder.
 *
 * Tiers (owner rule, Dec 1): 1 mile and 6 months first; if fewer than 3
 * sales remain, 2 miles and 9 months; then 3 miles and 12 months. Every tier
 * keeps the size (within 20%), bedroom (within 1) and bathroom (within 1)
 * rules whenever the home's figure is known.
 */

export const BRACKET_SIZE_TOLERANCE = 0.3;

export type SubjectFacts = {
  squareFootage: number | null; bedrooms: number | null; bathrooms: number | null;
  yearBuilt: number | null; propertyType: string | null;
};

export const MIN_SALE_PRICE = 20_000;
export const MIN_PRICE_PER_SQFT = 40;
export const MAX_PRICE_PER_SQFT = 600;
export const MIN_OUTLIER_HITS = 4;
export const OUTLIER_LOW_FACTOR = 0.65;
export const OUTLIER_HIGH_FACTOR = 1.5;

export type SoldComp = {
  /** Street name only; the house number is dropped before storage. */
  street: string;
  city: string;
  lat: number;
  lon: number;
  propertyType: string | null;
  beds: number | null;
  baths: number | null;
  sqft: number | null;
  yearBuilt: number | null;
  salePrice: number;
  /** ISO date of the last recorded sale. */
  saleDate: string;
};

export type RentcastEstimate = {
  price: number;
  low: number;
  high: number;
  subject: { sqft: number | null; beds: number | null; baths: number | null; propertyType: string | null };
};

/** What we cache and send to the browser. Never contains owner names. */
export type LookupPayload = {
  subjectFacts?: SubjectFacts | null;
  source: "RentCast";
  /** ISO timestamp of the RentCast request. */
  fetchedAt: string;
  subject: { lat: number; lon: number; label: string };
  comps: SoldComp[];
  /** Records RentCast said matched, when it told us (X-Total-Count). */
  totalCount: number | null;
  estimate: RentcastEstimate | null;
};

export type Home = { sqft: number | null; beds: number | null; baths: number | null };

export const TIERS = [
  { miles: 1, days: 183, label: "about a mile", months: 6 },
  { miles: 2, days: 274, label: "2 miles", months: 9 },
  { miles: 3, days: 365, label: "3 miles", months: 12 },
] as const;

/** Widest window we ask RentCast for, so every tier can be filled locally. */
export const FETCH_RADIUS_MILES = 3;
export const FETCH_SALE_DAYS = 365;
const EXCLUDED_TYPES = new Set(["Land", "Multi-Family", "Apartment"]);
export const MIN_LOOKUP_COMPS = 3;
export const MAX_SHOWN_COMPS = 10;

export function milesBetween(aLat: number, aLon: number, bLat: number, bLon: number): number {
  const r = 3958.8;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(bLat - aLat);
  const dLon = rad(bLon - aLon);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(rad(aLat)) * Math.cos(rad(bLat)) * Math.sin(dLon / 2) ** 2;
  return 2 * r * Math.asin(Math.sqrt(h));
}

export type PickedComp = SoldComp & {
  distance: number;
  daysAgo: number;
  monthsAgo: number;
  ppsf: number;
};

export type Selection = {
  /** 1, 2 or 3; null when even the widest tier has fewer than 3. */
  tier: 1 | 2 | 3 | null;
  comps: PickedComp[];
  message: string;
};

export function tierMessage(tier: 1 | 2 | 3 | null, found: number): string {
  if (tier === 1)
    return "These are sales within about a mile from the last 6 months, close to your home's size, bedrooms and bathrooms.";
  if (tier === 2)
    return "Not enough sales within a mile, so this includes sales up to 2 miles away from the last 9 months.";
  if (tier === 3)
    return "Not enough sales within 2 miles, so this includes sales up to 3 miles away from the last 12 months.";
  return found === 0
    ? "We found no matching sales within 3 miles in the last 12 months. Add sales you know of below."
    : `We found only ${found} matching ${found === 1 ? "sale" : "sales"} within 3 miles in the last 12 months. Add sales you know of below.`;
}

export function selectComps(p: LookupPayload, home: Home): Selection {
  const ref = Date.parse(p.fetchedAt);
  const base: PickedComp[] = [];
  for (const c of p.comps) {
    if (!c.sqft || c.sqft <= 0 || !c.salePrice || c.salePrice <= 0) continue;
    const ppsf = c.salePrice / c.sqft;
    if (c.salePrice < MIN_SALE_PRICE || ppsf < MIN_PRICE_PER_SQFT || ppsf > MAX_PRICE_PER_SQFT) continue;
    if (c.propertyType && EXCLUDED_TYPES.has(c.propertyType)) continue;
    const daysAgo = Math.max(0, (ref - Date.parse(c.saleDate)) / 86400000);
    base.push({
      ...c,
      distance: milesBetween(p.subject.lat, p.subject.lon, c.lat, c.lon),
      daysAgo,
      monthsAgo: daysAgo / 30.44,
      ppsf,
    });
  }
  const similar = (c: PickedComp) =>
    (!home.sqft || Math.abs(c.sqft! - home.sqft) / home.sqft <= 0.2) &&
    (home.beds == null || c.beds == null || Math.abs(c.beds - home.beds) <= 1) &&
    (home.baths == null || c.baths == null || Math.abs(c.baths - home.baths) <= 1);

  let last: PickedComp[] = [];
  let dropped = 0;
  const message = (tier: Selection["tier"], found: number) =>
    tierMessage(tier, found) + (dropped > 0
      ? ` We left out ${dropped} ${dropped === 1 ? "sale" : "sales"} priced far above or below the rest for their size.`
      : "");
  for (let i = 0; i < TIERS.length; i++) {
    const t = TIERS[i];
    let hits = base
      .filter((c) => c.distance <= t.miles && c.daysAgo <= t.days && similar(c))
      .sort((a, b) => a.distance - b.distance);
    dropped = 0;
    if (hits.length >= MIN_OUTLIER_HITS) {
      const prices = hits.map((c) => c.ppsf).sort((a, b) => a - b);
      const middle = Math.floor(prices.length / 2);
      const median = prices.length % 2 ? prices[middle] : (prices[middle - 1] + prices[middle]) / 2;
      const kept = hits.filter((c) => c.ppsf >= OUTLIER_LOW_FACTOR * median && c.ppsf <= OUTLIER_HIGH_FACTOR * median);
      dropped = hits.length - kept.length;
      hits = kept;
    }
    if (home.sqft && hits.length > 0) {
      const size = home.sqft;
      const smaller = hits.every((c) => c.sqft! < size);
      const larger = hits.every((c) => c.sqft! > size);
      if (smaller || larger) {
        const prices = hits.map((c) => c.ppsf).sort((a, b) => a - b);
        const m = Math.floor(prices.length / 2);
        const median = prices.length % 2 ? prices[m] : (prices[m - 1] + prices[m]) / 2;
        const brackets = base.filter((c) =>
          c.distance <= t.miles && c.daysAgo <= t.days &&
          (smaller ? c.sqft! > size : c.sqft! < size) &&
          Math.abs(c.sqft! - size) / size <= BRACKET_SIZE_TOLERANCE &&
          (home.beds == null || c.beds == null || Math.abs(c.beds - home.beds) <= 1) &&
          (home.baths == null || c.baths == null || Math.abs(c.baths - home.baths) <= 1) &&
          c.ppsf >= OUTLIER_LOW_FACTOR * median && c.ppsf <= OUTLIER_HIGH_FACTOR * median
        ).sort((a, b) => a.distance - b.distance).slice(0, 2);
        hits = [...hits.slice(0, MAX_SHOWN_COMPS - brackets.length), ...brackets];
      }
    }
    last = hits;
    if (hits.length >= MIN_LOOKUP_COMPS) {
      const tier = (i + 1) as 1 | 2 | 3;
      return { tier, comps: hits.slice(0, MAX_SHOWN_COMPS), message: message(tier, hits.length) };
    }
  }
  return { tier: null, comps: last.slice(0, MAX_SHOWN_COMPS), message: message(null, last.length) };
}
