export type Point = { latitude: number; longitude: number };
export const OFFICE: Point = { latitude: 34.7465, longitude: -92.4127 };
// Owner-approved estimates only. Aryeo is the source of truth at checkout.
export const TRAVEL_BANDS = [
  { maxMiles: 30, feeCents: 0 },
  { maxMiles: 50, feeCents: 9500 },
  { maxMiles: 90, feeCents: 17500 },
  { maxMiles: 110, feeCents: 22000 },
  { maxMiles: Infinity, feeCents: 35000 },
] as const;
export function milesBetween(a: Point, b: Point): number {
  const radians = (n: number) => n * Math.PI / 180;
  const dLat = radians(b.latitude - a.latitude);
  const dLon = radians(b.longitude - a.longitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(radians(a.latitude)) * Math.cos(radians(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 3958.7613 * 2 * Math.asin(Math.sqrt(Math.min(1, Math.max(0, h))));
}
export const estimatedDriveMiles = (a: Point, b: Point) => Math.round(milesBetween(a, b) * 1.2);
export const travelFeeCents = (miles: number) => TRAVEL_BANDS.find((band) => miles <= band.maxMiles)!.feeCents;
export function travelEstimate(point: Point) {
  const miles = estimatedDriveMiles(OFFICE, point);
  return { miles, feeCents: travelFeeCents(miles) };
}
