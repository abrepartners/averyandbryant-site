/**
 * Address to coordinates with the U.S. Census Bureau geocoder (free, no key,
 * no quota). It confirms the address is a real Arkansas address before any
 * RentCast request is spent, and gives the point we measure distances from.
 * https://geocoding.geo.census.gov/geocoder/ (Public_AR_Current benchmark).
 */
export type GeoResult = { lat: number; lon: number; state: string; matched: string };

type CensusBody = {
  result?: {
    addressMatches?: {
      coordinates?: { x?: number; y?: number };
      addressComponents?: { state?: string };
      matchedAddress?: string;
    }[];
  };
};

export function parseCensus(body: CensusBody): GeoResult | null {
  const m = body?.result?.addressMatches?.[0];
  const x = m?.coordinates?.x;
  const y = m?.coordinates?.y;
  if (typeof x !== "number" || typeof y !== "number" || !m?.matchedAddress) return null;
  return { lat: y, lon: x, state: m.addressComponents?.state ?? "", matched: m.matchedAddress };
}

export async function geocode(address: string, fetchImpl: typeof fetch = fetch): Promise<GeoResult | null> {
  const q = new URLSearchParams({ address, benchmark: "Public_AR_Current", format: "json" });
  try {
    const res = await fetchImpl(
      `https://geocoding.geo.census.gov/geocoder/locations/onelineaddress?${q}`,
      { cache: "no-store", signal: AbortSignal.timeout(10000) },
    );
    if (!res.ok) return null;
    return parseCensus((await res.json()) as CensusBody);
  } catch {
    return null;
  }
}
