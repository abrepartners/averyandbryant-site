import { test } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
registerHooks({ resolve(specifier, context, next) {
  return specifier === "server-only" ? { url: "data:text/javascript,export {};", shortCircuit: true } : next(specifier, context);
} });
const { geocode } = await import("../src/lib/geocode.ts");
const fixture = { result: { addressMatches: [{ matchedAddress: "500 WOODLANE ST, LITTLE ROCK, AR, 72201", coordinates: { x: -92.2896, y: 34.7465 },
  addressComponents: { fromAddress: "400", toAddress: "598", preDirection: "", streetName: "WOODLANE", suffixType: "ST", suffixDirection: "", city: "LITTLE ROCK", state: "AR", zip: "72201" } }] } };
test("match uses matched street number, title case, required coordinates and the Census contract", async (t) => {
  const signal = new AbortController().signal;
  t.mock.method(AbortSignal, "timeout", (ms) => { assert.equal(ms, 6000); return signal; });
  const result = await geocode("500 Woodlane St, Little Rock, AR 72201", async (input, init) => {
    const url = new URL(input);
    assert.equal(url.origin, "https://geocoding.geo.census.gov");
    assert.equal(url.pathname, "/geocoder/locations/onelineaddress");
    assert.equal(url.searchParams.get("address"), "500 Woodlane St, Little Rock, AR 72201");
    assert.equal(url.searchParams.get("benchmark"), "Public_AR_Current");
    assert.equal(url.searchParams.get("format"), "json");
    assert.equal(init.method, "GET");
    assert.equal(init.cache, "no-store");
    assert.equal(init.signal, signal);
    return Response.json(fixture);
  });
  assert.deepEqual(result, { status: "match", display: "500 Woodlane St, Little Rock, AR 72201", address: {
    street_number: "500", street_name: "Woodlane St", city: "Little Rock", state_or_province: "AR", postal_code: "72201", country: "US", latitude: 34.7465, longitude: -92.2896,
  } });
});
test("no match remains distinct from downtime", async () => {
  assert.deepEqual(await geocode("unknown", async () => Response.json({ result: { addressMatches: [] } })), { status: "none" });
});
for (const [name, fetcher] of [
  ["network", async () => { throw new Error("500 Woodlane St"); }],
  ["timeout", async () => { throw new DOMException("500 Woodlane St", "TimeoutError"); }],
  ["HTTP", async () => new Response("500 Woodlane St", { status: 503 })],
  ["malformed JSON", async () => new Response("not JSON")],
  ["invalid shape", async () => Response.json({})],
  ["missing coordinates", async () => Response.json({ result: { addressMatches: [{ ...fixture.result.addressMatches[0], coordinates: null }] } })],
]) test(`geocoder down for ${name}, without logging addresses`, async (t) => {
  const spies = ["info", "error", "warn", "log"].map((method) => t.mock.method(console, method, () => {}));
  assert.deepEqual(await geocode("500 Woodlane St", fetcher), { status: "down" });
  for (const spy of spies) assert.equal(spy.mock.callCount(), 0);
});
