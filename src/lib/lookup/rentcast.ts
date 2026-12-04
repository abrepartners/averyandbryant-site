import type { LookupPayload, RentcastEstimate, SoldComp, SubjectFacts } from "./comps";
import { FETCH_RADIUS_MILES, FETCH_SALE_DAYS } from "./comps";

/**
 * RentCast calls. Server only: the key is read by the caller from
 * RENTCAST_API_KEY and passed in; it never reaches the browser.
 *
 * Docs read 2026-12-01:
 *   GET /v1/properties  https://developers.rentcast.io/reference/property-records
 *     address or latitude/longitude + radius (miles, max 100), saleDateRange
 *     (days since last sale), propertyType (pipe-separated), limit (1 to
 *     500). Returns property records with lastSaleDate and lastSalePrice:
 *     closed sales from public records.
 *   GET /v1/avm/value   https://developers.rentcast.io/reference/value-estimate
 *     Returns price, priceRangeLow, priceRangeHigh, subjectProperty and
 *     comparables. Its comparables are sale LISTINGS (list price, listed and
 *     removed dates), not closed sales, so we use only its estimate.
 *   Billing: only HTTP 200 responses count as requests.
 *   suppressLogging=true keeps the request parameters out of RentCast's logs.
 */

export const RENTCAST_BASE = "https://api.rentcast.io/v1";

export type FetchOutcome =
  | { ok: true; comps: SoldComp[]; totalCount: number | null }
  | { ok: false; status: number; noResults: boolean };

type RawRecord = {
  addressLine1?: string | null;
  city?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  propertyType?: string | null;
  bedrooms?: number | null;
  bathrooms?: number | null;
  squareFootage?: number | null;
  yearBuilt?: number | null;
  lastSaleDate?: string | null;
  lastSalePrice?: number | null;
};

/** Keeps only what the calculator needs. Owner names, mailing addresses, tax and history data are dropped here. */
export function toSoldComp(r: RawRecord): SoldComp | null {
  if (
    typeof r.latitude !== "number" ||
    typeof r.longitude !== "number" ||
    typeof r.lastSalePrice !== "number" ||
    !r.lastSaleDate
  )
    return null;
  return {
    street: (r.addressLine1 ?? "").replace(/^\s*\d+[A-Za-z]?\s+/, "").trim(),
    city: r.city ?? "",
    lat: r.latitude,
    lon: r.longitude,
    propertyType: r.propertyType ?? null,
    beds: r.bedrooms ?? null,
    baths: r.bathrooms ?? null,
    sqft: r.squareFootage ?? null,
    yearBuilt: r.yearBuilt ?? null,
    salePrice: r.lastSalePrice,
    saleDate: r.lastSaleDate,
  };
}

export function soldSearchUrl(lat: number, lon: number): string {
  const q = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lon),
    radius: String(FETCH_RADIUS_MILES),
    saleDateRange: String(FETCH_SALE_DAYS),
    propertyType: "Single Family|Condo|Townhouse|Manufactured",
    limit: "500",
    includeTotalCount: "true",
    suppressLogging: "true",
  });
  return `${RENTCAST_BASE}/properties?${q}`;
}

export async function fetchSold(
  apiKey: string,
  lat: number,
  lon: number,
  fetchImpl: typeof fetch = fetch,
): Promise<FetchOutcome> {
  let res: Response;
  try {
    res = await fetchImpl(soldSearchUrl(lat, lon), {
      headers: { Accept: "application/json", "X-Api-Key": apiKey },
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    return { ok: false, status: 0, noResults: false };
  }
  if (res.status === 404) return { ok: false, status: 404, noResults: true };
  if (!res.ok) return { ok: false, status: res.status, noResults: false };
  const body = (await res.json().catch(() => null)) as RawRecord[] | null;
  if (!Array.isArray(body)) return { ok: false, status: 502, noResults: false };
  const total = Number(res.headers.get("x-total-count"));
  return {
    ok: true,
    comps: body.map(toSoldComp).filter((c): c is SoldComp => c !== null),
    totalCount: Number.isFinite(total) && total > 0 ? total : null,
  };
}

type RawAvm = {
  price?: number;
  priceRangeLow?: number;
  priceRangeHigh?: number;
  subjectProperty?: RawRecord | null;
};

/** Second request, only in RENTCAST_LOOKUP_MODE=sold-and-estimate. */
export async function fetchEstimate(
  apiKey: string,
  address: string,
  fetchImpl: typeof fetch = fetch,
): Promise<RentcastEstimate | null> {
  const q = new URLSearchParams({ address, compCount: "20", suppressLogging: "true" });
  try {
    const res = await fetchImpl(`${RENTCAST_BASE}/avm/value?${q}`, {
      headers: { Accept: "application/json", "X-Api-Key": apiKey },
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) return null;
    return toEstimate((await res.json()) as RawAvm);
  } catch {
    return null;
  }
}

export function toEstimate(b: RawAvm): RentcastEstimate | null {
  if (typeof b.price !== "number") return null;
  const s = b.subjectProperty ?? {};
  return {
    price: b.price,
    low: b.priceRangeLow ?? b.price,
    high: b.priceRangeHigh ?? b.price,
    subject: {
      sqft: s.squareFootage ?? null,
      beds: s.bedrooms ?? null,
      baths: s.bathrooms ?? null,
      propertyType: s.propertyType ?? null,
    },
  };
}

export type { LookupPayload };

/** Explicit allowlist: no owner, tax, mailing or sale history fields survive. */
export function toSubjectFacts(r: RawRecord): SubjectFacts {
  const number = (v: unknown) => typeof v === "number" && Number.isFinite(v) ? v : null;
  return {
    squareFootage: number(r.squareFootage), bedrooms: number(r.bedrooms),
    bathrooms: number(r.bathrooms), yearBuilt: number(r.yearBuilt),
    propertyType: typeof r.propertyType === "string" ? r.propertyType : null,
  };
}

export async function fetchSubject(apiKey: string, address: string, fetchImpl: typeof fetch = fetch): Promise<SubjectFacts | null> {
  const q = new URLSearchParams({ address, suppressLogging: "true" });
  try {
    const res = await fetchImpl(`${RENTCAST_BASE}/properties?${q}`, {
      headers: { Accept: "application/json", "X-Api-Key": apiKey },
      cache: "no-store", signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) return null;
    const rows = await res.json();
    return Array.isArray(rows) && rows[0] ? toSubjectFacts(rows[0]) : null;
  } catch {
    return null;
  }
}
