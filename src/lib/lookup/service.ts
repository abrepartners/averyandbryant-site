import { checkAddress, normalizeAddress } from "./address";
import type { LookupPayload, RentcastEstimate, SubjectFacts } from "./comps";
import type { GeoResult } from "./geocode";
import { centralDay, periodKey } from "./period";
import type { FetchOutcome } from "./rentcast";
import type { LookupStore } from "./store";

/**
 * One address lookup, every guard in a fixed order:
 *   1. honeypot, live mode switched on, store ready
 *   2. address shape, Arkansas only (free)
 *   3. cache by typed address (free)
 *   4. visitor limit: 2 a day per hashed IP and per cookie id
 *   5. Census geocode: real address, in Arkansas (free, no quota)
 *   6. cache by matched address (free)
 *   7. reserve RentCast units for this billing period, refused past the cap
 *   8. RentCast request(s); result cached 30 days under both keys
 * Anything that stops the lookup answers "manual" with a plain message and
 * the page keeps working with hand-entered sales.
 */

export const PLAN_LIMIT = 50;
export const MONTHLY_CAP = 45;
export const ALERT_AT = 40;
export const VISITOR_DAILY_LIMIT = 2;
export const CACHE_DAYS = 30;

export type LookupMode = "sold" | "sold-and-estimate";

export type ManualReason =
  | "off"
  | "not-ready"
  | "bad-request"
  | "not-arkansas"
  | "visitor-limit"
  | "not-found"
  | "cap"
  | "error";

export type LookupResponse =
  | { mode: "live"; cached: boolean; payload: LookupPayload }
  | { mode: "manual"; reason: ManualReason; message: string };

export const MESSAGES: Record<ManualReason, string> = {
  off: "Address lookup is not switched on yet. Enter recent sales below.",
  "not-ready": "Address lookup is not available right now. Enter recent sales below.",
  "bad-request": "We could not read that. Enter recent sales below.",
  "not-arkansas": "We only look up Arkansas addresses. Include the city, AR and the ZIP code, or enter sales below.",
  "visitor-limit": "You have used today's 2 address lookups. Enter sales below, or try again tomorrow.",
  "not-found": "We could not find that address. Check the spelling and ZIP code, or enter sales below.",
  cap: "Address lookups are paused for the rest of this month. Enter recent sales below.",
  error: "Our data provider did not answer. Nothing was saved. Enter recent sales below.",
};

export type LookupConfig = {
  live: boolean;
  storeReady: boolean;
  mode: LookupMode;
  billingDay: number;
};

export type LookupDeps = {
  store: LookupStore;
  geocode(address: string): Promise<GeoResult | null>;
  fetchSubject(address: string): Promise<SubjectFacts | null>;
  fetchSold(lat: number, lon: number): Promise<FetchOutcome>;
  fetchEstimate(address: string): Promise<RentcastEstimate | null>;
  now(): Date;
};

export type LookupInput = {
  address: string;
  honeypot?: string;
  /** Salted hashes: one of the IP, one of the cookie id. Never raw values. */
  visitorKeys: string[];
};

const manual = (reason: ManualReason): LookupResponse => ({
  mode: "manual",
  reason,
  message: MESSAGES[reason],
});

export async function runLookup(
  input: LookupInput,
  cfg: LookupConfig,
  deps: LookupDeps,
): Promise<LookupResponse> {
  if (input.honeypot) return manual("bad-request");
  if (!cfg.live) return manual("off");
  if (!cfg.storeReady) return manual("not-ready");

  const check = checkAddress(input.address);
  if (!check.ok) return manual(check.reason === "not-arkansas" ? "not-arkansas" : "bad-request");

  const now = deps.now();
  try {
    const typed = await deps.store.getCache(check.key, now);
    const subject = async (address: string) => {
      try { return await deps.fetchSubject(address); } catch { return null; }
    };
    const cached = async (payload: LookupPayload, keys: string[]): Promise<LookupResponse> => {
      if (!Object.prototype.hasOwnProperty.call(payload, "subjectFacts")) {
        const reserved = await deps.store.reserve(periodKey(now, cfg.billingDay), 1, MONTHLY_CAP);
        if (!reserved.allowed) return manual("cap");
        payload = { ...payload, subjectFacts: await subject(payload.subject.label) };
      }
      await deps.store.putCache(keys, payload, new Date(now.getTime() + CACHE_DAYS * 86400000));
      return { mode: "live", cached: true, payload };
    };
    if (typed) {
      if (Object.prototype.hasOwnProperty.call(typed, "subjectFacts")) return { mode: "live", cached: true, payload: typed };
      const visitor = await deps.store.hitVisitor(input.visitorKeys, centralDay(now), VISITOR_DAILY_LIMIT);
      if (!visitor.allowed) return manual("visitor-limit");
      return await cached(typed, [check.key, normalizeAddress(typed.subject.label)]);
    }

    const visitor = await deps.store.hitVisitor(input.visitorKeys, centralDay(now), VISITOR_DAILY_LIMIT);
    if (!visitor.allowed) return manual("visitor-limit");

    const geo = await deps.geocode(input.address);
    if (!geo) return manual("not-found");
    if (geo.state.toUpperCase() !== "AR") return manual("not-arkansas");

    const matchedKey = normalizeAddress(geo.matched);
    const matched = await deps.store.getCache(matchedKey, now);
    if (matched) {
      return await cached(matched, [check.key, matchedKey]);
    }

    const units = 2;
    const reserved = await deps.store.reserve(periodKey(now, cfg.billingDay), units, MONTHLY_CAP);
    if (!reserved.allowed) return manual("cap");
    if (cfg.mode === "sold-and-estimate") {
      const extra = await deps.store.reserve(periodKey(now, cfg.billingDay), 1, MONTHLY_CAP);
      if (!extra.allowed) return manual("cap");
    }

    // From here a unit is spent. RentCast bills only HTTP 200 responses, but
    // we never give units back: the counter may run slightly high, never low.
    const sold = await deps.fetchSold(geo.lat, geo.lon);
    if (!sold.ok && !sold.noResults) return manual("error");

    const estimate = cfg.mode === "sold-and-estimate" ? await deps.fetchEstimate(geo.matched) : null;

    const payload: LookupPayload = {
      subjectFacts: await subject(geo.matched),
      source: "RentCast",
      fetchedAt: now.toISOString(),
      subject: { lat: geo.lat, lon: geo.lon, label: geo.matched },
      comps: sold.ok ? sold.comps : [],
      totalCount: sold.ok ? sold.totalCount : 0,
      estimate,
    };
    await deps.store.putCache(
      [check.key, matchedKey],
      payload,
      new Date(now.getTime() + CACHE_DAYS * 86400000),
    );
    return { mode: "live", cached: false, payload };
  } catch {
    return manual("not-ready");
  }
}
