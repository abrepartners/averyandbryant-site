import "server-only";
import type { MatchedHome } from "./booking-rules";
export type GeocodeResult = { status: "match"; address: MatchedHome; display: string } | { status: "none" | "down" };
const titleCase = (text: string) => text.toLowerCase().replace(/\b[a-z]/g, (letter) => letter.toUpperCase());

export async function geocode(address: string, fetcher: typeof fetch = fetch): Promise<GeocodeResult> {
  try {
    const url = new URL("https://geocoding.geo.census.gov/geocoder/locations/onelineaddress");
    url.search = new URLSearchParams({ address, benchmark: "Public_AR_Current", format: "json" }).toString();
    const res = await fetcher(url, { method: "GET", cache: "no-store", signal: AbortSignal.timeout(6000) });
    if (res.status !== 200) return { status: "down" };
    const body = await res.json();
    const matches = body?.result?.addressMatches;
    if (!Array.isArray(matches)) return { status: "down" };
    if (!matches.length) return { status: "none" };
    const match = matches[0];
    const street = typeof match.matchedAddress === "string" ? match.matchedAddress.split(",")[0].trim().match(/^(\d+\S*)\s+(.+)$/) : null;
    const c = match.addressComponents;
    const { x, y } = match.coordinates ?? {};
    if (!street || !c || [c.city, c.state, c.zip].some((v) => typeof v !== "string" || !v) ||
        typeof x !== "number" || typeof y !== "number" || !Number.isFinite(x) || !Number.isFinite(y) || Math.abs(x) > 180 || Math.abs(y) > 90) return { status: "down" };
    const result: MatchedHome = { street_number: street[1], street_name: titleCase(street[2]), city: titleCase(c.city),
      state_or_province: c.state.toUpperCase(), postal_code: c.zip, country: "US", latitude: y, longitude: x };
    return { status: "match", address: result, display: `${result.street_number} ${result.street_name}, ${result.city}, ${result.state_or_province} ${result.postal_code}` };
  } catch {
    return { status: "down" };
  }
}
