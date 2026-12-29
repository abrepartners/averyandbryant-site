import type { MatchedHome } from "./booking-rules";

export type TypedAddress = { street: string; city: string; zip: string };
const spaces = (value: string) => value.trim().replace(/\s+/g, " ");

export function guessAddress(text: string): TypedAddress {
  const clean = typeof text === "string" ? spaces(text) : "";
  const parts = clean.split(",").map(spaces);
  const zips = clean.match(/\b\d{5}\b/g);
  const city = (parts[1] ?? "").replace(/(?:^|\s)(?:[A-Z]{2}|Arkansas)(?:\s+\d{5}(?:-\d{4})?)?$/i, "");
  return { street: parts[0], city: spaces(city), zip: zips?.[zips.length - 1] ?? "" };
}

export function cleanTyped(value: unknown): TypedAddress | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Record<string, unknown>;
  if ([v.street, v.city, v.zip].some((field) => typeof field !== "string" || /\p{Cc}/u.test(field))) return null;
  const street = spaces(v.street as string);
  const city = spaces(v.city as string);
  const zip = spaces(v.zip as string);
  return street.length >= 3 && street.length <= 120 && city.length >= 2 && city.length <= 60 && /^\d{5}$/.test(zip)
    ? { street, city, zip } : null;
}

export function typedHome(typed: TypedAddress, centers: Record<string, number[]>): MatchedHome | null {
  const point = Object.hasOwn(centers, typed.zip) ? centers[typed.zip] : undefined;
  if (!point || point.length !== 2 || !point.every(Number.isFinite)) return null;
  const [first, ...rest] = typed.street.split(" ");
  const numbered = /^\d+[A-Za-z]?$/.test(first);
  return { street_number: numbered ? first : "", street_name: numbered ? rest.join(" ") : typed.street,
    city: typed.city, state_or_province: "AR", postal_code: typed.zip, country: "US", latitude: point[0], longitude: point[1] };
}

export function typedDisplay(typed: TypedAddress): string {
  return `${typed.street}, ${typed.city}, AR ${typed.zip}`;
}
