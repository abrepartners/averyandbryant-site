// Address lookup: every limit, cache and fallback path, with no network.
// RentCast and the Census geocoder are replaced by recorded fixtures shaped
// exactly like the documented responses (see tests/fixtures/).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { runLookup, MESSAGES, MONTHLY_CAP } from "../src/lib/lookup/service.ts";
import { MemoryStore } from "../src/lib/lookup/store.ts";
import { selectComps, tierMessage } from "../src/lib/lookup/comps.ts";
import { checkAddress } from "../src/lib/lookup/address.ts";
import { toSoldComp, toEstimate, fetchSold, soldSearchUrl, toSubjectFacts, fetchSubject } from "../src/lib/lookup/rentcast.ts";
import { parseCensus } from "../src/lib/lookup/geocode.ts";
import { periodKey } from "../src/lib/lookup/period.ts";
import { SupabaseStore } from "../src/lib/lookup/supabase-store.ts";

const fx = (name) => JSON.parse(readFileSync(new URL(`./fixtures/${name}`, import.meta.url), "utf8"));
const NOW = new Date("2026-12-01T18:00:00.000Z");
const ADDRESS = "100 Fixture Ln, Little Rock, AR 72205";
const CFG = { live: true, storeReady: true, mode: "sold", billingDay: 1 };

function deps(store, over = {}) {
  const calls = { geocode: 0, sold: 0, estimate: 0 };
  const d = {
    store,
    now: () => NOW,
    geocode: async () => {
      calls.geocode++;
      return parseCensus(fx("census-geocode-little-rock.json"));
    },
    fetchSold: async () => {
      calls.sold++;
      return { ok: true, comps: fx("rentcast-properties-little-rock-tier1.json").map(toSoldComp).filter(Boolean), totalCount: null };
    },
    fetchSubject: async () => toSubjectFacts(fx("rentcast-properties-little-rock-tier1.json")[0]),
    fetchEstimate: async () => {
      calls.estimate++;
      return toEstimate(fx("rentcast-doc-examples/avm-value-success.json"));
    },
    ...over,
  };
  return { d, calls };
}
const visitor = (n = 1) => ({ address: ADDRESS, visitorKeys: [`ip-${n}`, `cookie-${n}`] });

test("documented /properties example maps to a sold comp and drops owner data", () => {
  const raw = fx("rentcast-doc-examples/properties-success.json")[0];
  const c = toSoldComp(raw);
  assert.equal(c.salePrice, 270000);
  assert.equal(c.saleDate, "2024-11-18T00:00:00.000Z");
  assert.equal(c.street, "Grand Lake Dr"); // house number dropped
  const json = JSON.stringify(c);
  assert.ok(!json.includes("Villarreal") && !json.includes("owner") && !json.includes("taxAssessments"));
});

test("documented /avm/value example maps to an estimate", () => {
  const e = toEstimate(fx("rentcast-doc-examples/avm-value-success.json"));
  assert.deepEqual([e.price, e.low, e.high], [250000, 195000, 304000]);
  assert.equal(e.subject.sqft, 1878);
});

test("sold search asks once with wide bounds and suppressed logging", () => {
  const u = new URL(soldSearchUrl(34.7464, -92.288));
  assert.equal(u.pathname, "/v1/properties");
  assert.equal(u.searchParams.get("radius"), "3");
  assert.equal(u.searchParams.get("saleDateRange"), "365");
  assert.equal(u.searchParams.get("limit"), "500");
  assert.equal(u.searchParams.get("suppressLogging"), "true");
});

test("tier 1: within a mile, 6 months, similar size and rooms", () => {
  const payload = { source: "RentCast", fetchedAt: NOW.toISOString(), subject: { lat: 34.7464, lon: -92.288, label: "x" }, comps: fx("rentcast-properties-little-rock-tier1.json").map(toSoldComp).filter(Boolean), totalCount: null, estimate: null };
  const s = selectComps(payload, { sqft: 2000, beds: 3, baths: 2 });
  assert.equal(s.tier, 1);
  assert.equal(s.comps.length, 4);
  assert.ok(s.comps.every((c) => c.distance <= 1 && c.monthsAgo <= 6.1));
  assert.equal(s.message, "These are sales within about a mile from the last 6 months, close to your home's size, bedrooms and bathrooms.");
  // Land with no square feet, the far sale, the old sale and the big house are out.
  assert.ok(!s.comps.some((c) => /Vacant|Faraway|Oldsale|Bighouse/.test(c.street)));
});

test("tier 2 and tier 3 widen and say so; correcting size recomputes for free", () => {
  const payload = { source: "RentCast", fetchedAt: NOW.toISOString(), subject: { lat: 34.7464, lon: -92.288, label: "x" }, comps: fx("rentcast-properties-little-rock-tier2.json").map(toSoldComp).filter(Boolean), totalCount: null, estimate: null };
  const t2 = selectComps(payload, { sqft: 2000, beds: 3, baths: 2 });
  assert.equal(t2.tier, 2);
  assert.equal(t2.message, "Not enough sales within a mile, so this includes sales up to 2 miles away from the last 9 months.");
  // Move the three outer sales to 2.5 miles due north: only tier 3 reaches 3.
  const far = { ...payload, comps: payload.comps.map((c, i) => (i >= 2 ? { ...c, lat: 34.7464 + 2.5 / 69.05, lon: -92.288 } : c)) };
  const t3 = selectComps(far, { sqft: 2000, beds: 3, baths: 2 });
  assert.equal(t3.tier, 3);
  assert.equal(t3.message, "Not enough sales within 2 miles, so this includes sales up to 3 miles away from the last 12 months.");
  // A 3,000 sq ft home matches none of these 2,000 sq ft sales.
  const none = selectComps(payload, { sqft: 3000, beds: 3, baths: 2 });
  assert.equal(none.tier, null);
  assert.equal(none.message, tierMessage(null, 0));
});

test("Arkansas only, checked before anything is spent", async () => {
  for (const a of ["500 Main St, Dallas, TX 75201", "1 Main St Springfield", "12 Elm St, Memphis, TN 38103"]) {
    assert.equal(checkAddress(a).ok, false, a);
  }
  assert.equal(checkAddress("500 Woodlane St, Little Rock, AR 72201").ok, true);
  assert.equal(checkAddress("12 Oak Dr Conway Arkansas 72034").ok, true);
  const store = new MemoryStore();
  const { d, calls } = deps(store);
  const r = await runLookup({ address: "500 Main St, Dallas, TX 75201", visitorKeys: ["a", "b"] }, CFG, d);
  assert.equal(r.reason, "not-arkansas");
  assert.equal(await store.used(periodKey(NOW)), 0);
  assert.equal(store.visitors.size, 0);
  assert.deepEqual(calls, { geocode: 0, sold: 0, estimate: 0 });
});

test("no key means manual mode, with no error and no spend", async () => {
  const store = new MemoryStore();
  const { d, calls } = deps(store);
  const r = await runLookup(visitor(), { ...CFG, live: false }, d);
  assert.equal(r.mode, "manual");
  assert.equal(r.reason, "off");
  assert.equal(r.message, MESSAGES.off);
  assert.deepEqual(calls, { geocode: 0, sold: 0, estimate: 0 });
});

test("no shared store means manual mode", async () => {
  const { d } = deps(new MemoryStore());
  const r = await runLookup(visitor(), { ...CFG, storeReady: false }, d);
  assert.equal(r.reason, "not-ready");
});

test("first lookup costs two units; the repeat is a free cache hit", async () => {
  const store = new MemoryStore();
  const { d, calls } = deps(store);
  const a = await runLookup(visitor(1), CFG, d);
  assert.equal(a.mode, "live");
  assert.equal(a.cached, false);
  assert.equal(await store.used(periodKey(NOW)), 2);
  // Another visitor, same address typed differently: cache, no spend, no visitor count.
  const b = await runLookup({ address: "100 fixture lane little rock ar 72205", visitorKeys: ["ip-9", "cookie-9"] }, CFG, d);
  assert.equal(b.mode, "live");
  assert.equal(b.cached, true);
  assert.equal(await store.used(periodKey(NOW)), 2);
  assert.equal(calls.sold, 1);
  assert.ok(![...store.visitors.keys()].some((k) => k.includes("ip-9")));
});

test("cache hit by the geocoded address also costs nothing", async () => {
  const store = new MemoryStore();
  const { d, calls } = deps(store);
  await runLookup(visitor(1), CFG, d);
  const r = await runLookup({ address: "100 Fixture Lane, Little Rock, Arkansas 72205-0001", visitorKeys: ["ip-2", "cookie-2"] }, CFG, d);
  assert.equal(r.cached, true);
  assert.equal(calls.sold, 1);
  assert.equal(await store.used(periodKey(NOW)), 2);
});

test("third lookup in a day by one visitor is refused with a friendly message", async () => {
  const store = new MemoryStore();
  const { d } = deps(store);
  const addrs = ["1 A St, Little Rock, AR 72205", "2 B St, Little Rock, AR 72205", "3 C St, Little Rock, AR 72205"];
  const r = [];
  for (const a of addrs) r.push(await runLookup({ address: a, visitorKeys: ["ip-1", "cookie-1"] }, CFG, d));
  assert.equal(r[0].mode, "live");
  assert.equal(r[1].mode, "live");
  assert.equal(r[2].mode, "manual");
  assert.equal(r[2].reason, "visitor-limit");
  assert.equal(r[2].message, "You have used today's 2 address lookups. Enter sales below, or try again tomorrow.");
  // A fresh cookie from the same IP is still refused.
  const sameIp = await runLookup({ address: "4 D St, Little Rock, AR 72205", visitorKeys: ["ip-1", "cookie-new"] }, CFG, d);
  assert.equal(sameIp.reason, "visitor-limit");
  // The fake geocoder matches every address to the same house, so the second
  // lookup was a free cache hit by matched address: two units spent in all.
  assert.equal(await store.used(periodKey(NOW)), 2);
});

test("the 46th reservation is refused and the page falls back to manual", async () => {
  const store = new MemoryStore();
  const period = periodKey(NOW);
  for (let i = 0; i < MONTHLY_CAP; i++) assert.equal((await store.reserve(period, 1, MONTHLY_CAP)).allowed, true);
  assert.equal(await store.used(period), 45);
  const forty6 = await store.reserve(period, 1, MONTHLY_CAP);
  assert.equal(forty6.allowed, false);
  assert.equal(forty6.used, 45);
  const { d, calls } = deps(store);
  const r = await runLookup(visitor(7), CFG, d);
  assert.equal(r.mode, "manual");
  assert.equal(r.reason, "cap");
  assert.equal(calls.sold, 0);
  assert.equal(await store.used(period), 45);
});

test("estimate mode reserves 3 and is refused at 44 used", async () => {
  const store = new MemoryStore();
  const period = periodKey(NOW);
  for (let i = 0; i < 44; i++) await store.reserve(period, 1, MONTHLY_CAP);
  const { d, calls } = deps(store);
  const r = await runLookup(visitor(3), { ...CFG, mode: "sold-and-estimate" }, d);
  assert.equal(r.reason, "cap");
  assert.equal(calls.estimate, 0);
  const fresh = new MemoryStore();
  const { d: d2, calls: c2 } = deps(fresh);
  const ok = await runLookup(visitor(4), { ...CFG, mode: "sold-and-estimate" }, d2);
  assert.equal(ok.mode, "live");
  assert.equal(ok.payload.estimate.price, 250000);
  assert.equal(await fresh.used(period), 3);
  assert.deepEqual([c2.sold, c2.estimate], [1, 1]);
});

test("RentCast error means manual mode with a plain message; the unit stays spent", async () => {
  const store = new MemoryStore();
  const { d } = deps(store, { fetchSold: async () => ({ ok: false, status: 500, noResults: false }) });
  const r = await runLookup(visitor(5), CFG, d);
  assert.equal(r.mode, "manual");
  assert.equal(r.reason, "error");
  assert.equal(r.message, "Our data provider did not answer. Nothing was saved. Enter recent sales below.");
  assert.equal(await store.used(periodKey(NOW)), 2);
  assert.equal(store.cache.size, 0);
});

test("RentCast 404 (no records) is a live answer with no sales", async () => {
  const store = new MemoryStore();
  const { d } = deps(store, { fetchSold: async () => ({ ok: false, status: 404, noResults: true }) });
  const r = await runLookup(visitor(6), CFG, d);
  assert.equal(r.mode, "live");
  assert.equal(r.payload.comps.length, 0);
});

test("fetchSold reads status codes the way the docs describe", async () => {
  const mk = (status, body, headers = {}) => async () => new Response(JSON.stringify(body), { status, headers });
  const errors = fx("rentcast-doc-examples/errors.json");
  assert.deepEqual(await fetchSold("k", 1, 2, mk(429, errors["429"])), { ok: false, status: 429, noResults: false });
  assert.deepEqual(await fetchSold("k", 1, 2, mk(404, {})), { ok: false, status: 404, noResults: true });
  const ok = await fetchSold("k", 1, 2, mk(200, fx("rentcast-doc-examples/properties-success.json"), { "x-total-count": "7" }));
  assert.equal(ok.ok, true);
  assert.equal(ok.totalCount, 7);
  const thrown = await fetchSold("k", 1, 2, async () => { throw new Error("offline"); });
  assert.equal(thrown.ok, false);
});

test("geocoder misses and out-of-state matches stop before any reservation", async () => {
  const store = new MemoryStore();
  const { d } = deps(store, { geocode: async () => null });
  assert.equal((await runLookup(visitor(8), CFG, d)).reason, "not-found");
  const { d: d2 } = deps(store, { geocode: async () => ({ lat: 1, lon: 2, state: "TX", matched: "1 X ST, TX" }) });
  assert.equal((await runLookup(visitor(9), CFG, d2)).reason, "not-arkansas");
  assert.equal(await store.used(periodKey(NOW)), 0);
});

test("honeypot filled: refused without touching anything", async () => {
  const store = new MemoryStore();
  const { d, calls } = deps(store);
  const r = await runLookup({ ...visitor(), honeypot: "http://spam" }, CFG, d);
  assert.equal(r.reason, "bad-request");
  assert.equal(store.visitors.size, 0);
  assert.equal(calls.geocode, 0);
});

test("billing period follows the RentCast renewal day", () => {
  assert.equal(periodKey(new Date("2026-12-01T12:00:00Z"), 1), "2026-12-01");
  assert.equal(periodKey(new Date("2026-12-14T12:00:00Z"), 15), "2026-11-15");
  assert.equal(periodKey(new Date("2026-01-03T12:00:00Z"), 10), "2025-12-10");
});

test("Supabase store uses only RPCs with the publishable key and gated tokens", async () => {
  const seen = [];
  const payload = { fetchedAt: NOW.toISOString(), comps: [] };
  const f = async (url, init) => {
    seen.push({ url, init });
    if (url.endsWith("home_lookup_reserve_t")) return Response.json([{ allowed: false, used: 45 }]);
    if (url.endsWith("home_lookup_visitor_hit_t")) return Response.json(true);
    if (url.endsWith("home_lookup_usage_public")) return Response.json([{ period: "2026-12-01", used: 12, cap: 45 }]);
    if (url.endsWith("home_lookup_cache_get_t")) return Response.json(payload);
    return new Response(null, { status: 204 });
  };
  const s = new SupabaseStore("https://example.supabase.co/", "publishable-test", "token-test", f);
  assert.deepEqual(await s.reserve("2026-12-01", 1, 45), { allowed: false, used: 45 });
  assert.deepEqual(await s.hitVisitor(["a"], "2026-12-01", 2), { allowed: true });
  assert.deepEqual(await s.getCache("address", NOW), payload);
  await s.putCache(["address", "matched"], payload, NOW);
  assert.equal(await s.used("2026-12-01"), 12);
  assert.equal(await s.used("2026-11-01"), 0);
  assert.equal(seen.length, 7);
  for (const { url, init } of seen) {
    assert.match(url, /^https:\/\/example\.supabase\.co\/rest\/v1\/rpc\/home_lookup_(reserve_t|visitor_hit_t|cache_get_t|cache_put_t|usage_public)$/);
    assert.equal(init.method, "POST");
    assert.equal(init.headers.apikey, "publishable-test");
    assert.equal(init.headers.Authorization, "Bearer publishable-test");
    assert.equal(init.cache, "no-store");
    const args = JSON.parse(init.body);
    assert.equal(args.p_token, url.endsWith("usage_public") ? undefined : "token-test");
  }
  assert.deepEqual(JSON.parse(seen[0].init.body), { p_token: "token-test", p_period: "2026-12-01", p_units: 1, p_cap: 45 });
  assert.deepEqual(JSON.parse(seen[1].init.body), { p_token: "token-test", p_keys: ["a"], p_day: "2026-12-01", p_limit: 2 });
  assert.deepEqual(JSON.parse(seen[2].init.body), { p_token: "token-test", p_address_key: "address" });
  for (const [i, key] of [[3, "address"], [4, "matched"]]) {
    assert.deepEqual(JSON.parse(seen[i].init.body), { p_token: "token-test", p_address_key: key, p_payload: payload, p_fetched_at: payload.fetchedAt, p_expires_at: NOW.toISOString() });
  }
});

test("Supabase cache miss is null", async () => {
  const s = new SupabaseStore("https://example.supabase.co", "publishable-test", "token-test", async () => Response.json(null));
  assert.equal(await s.getCache("missing", NOW), null);
});

test("token rejection and HTTP errors fall back to manual without exposing details", async () => {
  for (const [status, body] of [[401, { message: "lookup token rejected" }], [200, { message: "lookup token rejected" }], [500, { message: "internal details" }]]) {
    const s = new SupabaseStore("https://example.supabase.co", "publishable-test", "token-test", async () => Response.json(body, { status }));
    const { d, calls } = deps(s);
    assert.deepEqual(await runLookup(visitor(), CFG, d), { mode: "manual", reason: "not-ready", message: MESSAGES["not-ready"] });
    assert.deepEqual(calls, { geocode: 0, sold: 0, estimate: 0 });
  }
});

// Run after: RENTCAST_API_KEY=<dummy> npm run build, then BUNDLE_DUMMY_KEY=<dummy> npm test
test("the key never appears in any browser bundle", { skip: !existsSync(new URL("../.next/static", import.meta.url)) }, () => {
  const root = new URL("../.next/static", import.meta.url).pathname;
  const files = [];
  const walk = (dir) => {
    for (const f of readdirSync(dir)) {
      const p = path.join(dir, f);
      statSync(p).isDirectory() ? walk(p) : files.push(p);
    }
  };
  walk(root);
  const dummy = process.env.BUNDLE_DUMMY_KEY;
  for (const f of files) {
    const t = readFileSync(f, "utf8");
    assert.ok(!t.includes("RENTCAST_API_KEY"), `env name in ${f}`);
    assert.ok(!t.includes("LOOKUP_DB_TOKEN"), `lookup token name in ${f}`);
    assert.ok(!t.includes("SUPABASE_PUBLISHABLE_KEY"), `store config in ${f}`);
    assert.ok(!t.includes("api.rentcast.io"), `RentCast URL in ${f}`);
    if (dummy) assert.ok(!t.includes(dummy), `dummy key in ${f}`);
  }
  assert.ok(files.length > 0);
});

test("subject record is an allowlist and fetch uses address with suppressed logging", async () => {
  const raw = fx("rentcast-doc-examples/properties-success.json")[0];
  const expected = { squareFootage: raw.squareFootage ?? null, bedrooms: raw.bedrooms ?? null, bathrooms: raw.bathrooms ?? null, yearBuilt: raw.yearBuilt ?? null, propertyType: raw.propertyType ?? null };
  assert.deepEqual(toSubjectFacts(raw), expected);
  const facts = await fetchSubject("fixture", ADDRESS, async (url, init) => {
    const u = new URL(url);
    assert.equal(u.searchParams.get("address"), ADDRESS);
    assert.equal(u.searchParams.get("suppressLogging"), "true");
    assert.equal(init.headers["X-Api-Key"], "fixture");
    return Response.json([raw]);
  });
  assert.deepEqual(facts, expected);
  assert.equal(await fetchSubject("fixture", ADDRESS, async () => { throw Error("offline"); }), null);
});

test("old cache reserves one unit and upgrades; subjectFacts key makes subsequent hits free", async () => {
  const store = new MemoryStore();
  const { d, calls } = deps(store);
  const first = await runLookup(visitor(), CFG, d);
  const old = { ...first.payload };
  delete old.subjectFacts;
  await store.putCache([checkAddress(ADDRESS).key], old, new Date("2027-01-01"));
  const upgraded = await runLookup(visitor(2), CFG, d);
  assert.equal(upgraded.cached, true);
  assert.ok(upgraded.payload.subjectFacts.squareFootage);
  assert.equal(await store.used(periodKey(NOW)), 3);
  assert.equal(calls.sold, 1);
  await runLookup(visitor(3), CFG, d);
  assert.equal(await store.used(periodKey(NOW)), 3);
});

test("subject failure preserves comps and caches a null key for a free repeat", async () => {
  const store = new MemoryStore();
  const { d } = deps(store, { fetchSubject: async () => { throw Error("offline"); } });
  const r = await runLookup(visitor(), CFG, d);
  assert.equal(r.mode, "live");
  assert.equal(r.payload.subjectFacts, null);
  assert.ok(r.payload.comps.length);
  await runLookup(visitor(2), CFG, d);
  assert.equal(await store.used(periodKey(NOW)), 2);
});

test("two-unit fresh lookup is refused at 44 without calling providers", async () => {
  const store = new MemoryStore();
  await store.reserve(periodKey(NOW), 44, MONTHLY_CAP);
  const { d, calls } = deps(store);
  assert.equal((await runLookup(visitor(), CFG, d)).reason, "cap");
  assert.equal(calls.sold, 0);
  assert.equal(await store.used(periodKey(NOW)), 44);
});
