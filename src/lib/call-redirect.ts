import { CALL_DESTINATIONS } from "./booking-paths";

// Source context that may ride along to the calendar, each value capped.
export const PASSTHROUGH_KEYS = ["interest", "source", "utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"];
const MAX_VALUE_LENGTH = 100;

export function destinationFor(service: string, search: URLSearchParams): URL | null {
  if (!Object.hasOwn(CALL_DESTINATIONS, service)) return null;
  const target = new URL(CALL_DESTINATIONS[service as keyof typeof CALL_DESTINATIONS]);
  for (const key of PASSTHROUGH_KEYS) {
    const value = search.get(key);
    if (value) target.searchParams.set(key, value.slice(0, MAX_VALUE_LENGTH));
  }
  return target;
}

/** 307 to the fixed destination (with allowed query), or 404 for an unknown service. */
export function callResponse(service: string, search: URLSearchParams): Response {
  const target = destinationFor(service, search);
  if (!target) return new Response("Not found", { status: 404 });
  return Response.redirect(target, 307);
}
