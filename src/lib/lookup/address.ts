/**
 * Address checks that cost nothing: run before the cache, the visitor limit
 * and any RentCast request. Arkansas only (service area, and it protects the
 * monthly quota).
 */

const SUFFIXES: Record<string, string> = {
  STREET: "ST", AVENUE: "AVE", ROAD: "RD", DRIVE: "DR", LANE: "LN", COURT: "CT",
  CIRCLE: "CIR", BOULEVARD: "BLVD", PLACE: "PL", TERRACE: "TER", PARKWAY: "PKWY",
  HIGHWAY: "HWY", TRAIL: "TRL", COVE: "CV", POINT: "PT",
  NORTH: "N", SOUTH: "S", EAST: "E", WEST: "W", ARKANSAS: "AR",
};

/** Uppercase, punctuation out, common words shortened: the cache key. */
export function normalizeAddress(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[.,#]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .map((w) => SUFFIXES[w] ?? w)
    .join(" ");
}

/** Arkansas ZIP codes run 716 to 729. */
const AR_ZIP = /\b7(1[6-9]|2[0-9])\d{2}\b/;

export type AddressCheck =
  | { ok: true; key: string }
  | { ok: false; reason: "empty" | "too-long" | "not-arkansas" };

export function checkAddress(raw: string): AddressCheck {
  const trimmed = (raw ?? "").trim();
  if (trimmed.length < 8) return { ok: false, reason: "empty" };
  if (trimmed.length > 160) return { ok: false, reason: "too-long" };
  const key = normalizeAddress(trimmed);
  const words = key.split(" ");
  const statedAR = words.includes("AR");
  const zip = key.match(/\b\d{5}\b(?!.*\b\d{5}\b)/)?.[0];
  if (zip && !AR_ZIP.test(zip)) return { ok: false, reason: "not-arkansas" };
  if (!statedAR && !(zip && AR_ZIP.test(zip))) return { ok: false, reason: "not-arkansas" };
  // A different state named after the street part (", TX 75001") is not ours.
  const otherState = /\b(AL|AK|AZ|CA|CO|CT|DE|FL|GA|HI|ID|IL|IN|IA|KS|KY|LA|ME|MD|MA|MI|MN|MS|MO|MT|NE|NV|NH|NJ|NM|NY|NC|ND|OH|OK|OR|PA|RI|SC|SD|TN|TX|UT|VT|VA|WA|WV|WI|WY)\s+\d{5}\b/;
  if (otherState.test(key)) return { ok: false, reason: "not-arkansas" };
  return { ok: true, key };
}
