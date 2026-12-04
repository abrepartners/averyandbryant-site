import "server-only";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { parseCensus, geocode } from "./geocode";
import { fetchEstimate, fetchSold, fetchSubject, toSubjectFacts, toEstimate, toSoldComp } from "./rentcast";
import { MemoryStore, type LookupStore } from "./store";
import { SupabaseStore } from "./supabase-store";
import type { LookupConfig, LookupDeps, LookupMode } from "./service";
import type { SoldComp } from "./comps";

/**
 * Wires the lookup to the environment. Server only.
 *   RENTCAST_API_KEY            turns live lookups on (never sent to the browser)
 *   SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, LOOKUP_DB_TOKEN   the shared counter and cache
 *   LOOKUP_HASH_SALT            salt for visitor hashes
 *   RENTCAST_BILLING_DAY        day of month the RentCast plan renews (default 1)
 *   RENTCAST_LOOKUP_MODE        "sold" (2 requests, default) or "sold-and-estimate" (3)
 *   RENTCAST_FAKE               "tier1" or "tier2": fixture data for local tests.
 *                               Ignored when VERCEL_ENV is production or preview.
 */

const g = globalThis as unknown as { __abLookupMemory?: MemoryStore };

export function fakeFixture(): string | null {
  const v = process.env.RENTCAST_FAKE;
  const env = process.env.VERCEL_ENV;
  if (!v || env === "production" || env === "preview") return null;
  return v === "tier2" ? "tier2" : "tier1";
}

export function lookupStore(): LookupStore | null {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  const token = process.env.LOOKUP_DB_TOKEN;
  if (url && key && token) return new SupabaseStore(url, key, token);
  // On Vercel an in-memory counter would reset per instance, so the caps
  // could not hold: no shared store, no live lookups.
  const env = process.env.VERCEL_ENV;
  if (env === "production" || env === "preview") return null;
  g.__abLookupMemory ??= new MemoryStore();
  return g.__abLookupMemory;
}

export function lookupConfig(store: LookupStore | null): LookupConfig {
  const mode: LookupMode =
    process.env.RENTCAST_LOOKUP_MODE === "sold-and-estimate" ? "sold-and-estimate" : "sold";
  return {
    live: Boolean(
      process.env.RENTCAST_API_KEY && process.env.SUPABASE_URL &&
      process.env.SUPABASE_PUBLISHABLE_KEY && process.env.LOOKUP_DB_TOKEN,
    ) || fakeFixture() !== null,
    storeReady: store !== null,
    mode,
    billingDay: Number(process.env.RENTCAST_BILLING_DAY) || 1,
  };
}

export function visitorKeys(ip: string, cookieId: string): string[] {
  const salt = process.env.LOOKUP_HASH_SALT || "ab-local-dev-salt";
  const h = (s: string) => createHash("sha256").update(`${salt}|${s}`).digest("hex");
  return [h(`ip:${ip}`), h(`cookie:${cookieId}`)];
}

function fixture(name: string): unknown {
  return JSON.parse(readFileSync(path.join(process.cwd(), "tests", "fixtures", name), "utf8"));
}

export function lookupDeps(store: LookupStore): LookupDeps {
  const fake = fakeFixture();
  if (fake) {
    return {
      store,
      now: () => new Date(),
      geocode: async () => parseCensus(fixture("census-geocode-little-rock.json") as never),
      fetchSold: async () => ({
        ok: true,
        comps: (fixture(`rentcast-properties-little-rock-${fake}.json`) as never[])
          .map(toSoldComp)
          .filter((c): c is SoldComp => c !== null)
          // Fixture dates are fixed; shift them so "months ago" holds today.
          .map((c) => ({ ...c, saleDate: shift(c.saleDate) })),
        totalCount: null,
      }),
      fetchSubject: async () => toSubjectFacts((fixture("rentcast-properties-little-rock-tier1.json") as never[])[0]),
      fetchEstimate: async () =>
        toEstimate(fixture("rentcast-doc-examples/avm-value-success.json") as never),
    };
  }
  const key = process.env.RENTCAST_API_KEY ?? "";
  return {
    store,
    now: () => new Date(),
    geocode: (a) => geocode(a),
    fetchSold: (lat, lon) => fetchSold(key, lat, lon),
    fetchSubject: (a) => fetchSubject(key, a),
    fetchEstimate: (a) => fetchEstimate(key, a),
  };
}

const FIXTURE_DAY = Date.parse("2026-12-01T00:00:00.000Z");
function shift(iso: string): string {
  return new Date(Date.parse(iso) + (Date.now() - FIXTURE_DAY)).toISOString();
}
