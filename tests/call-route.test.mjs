import { test } from "node:test";
import assert from "node:assert/strict";
import { destinationFor, callResponse } from "../src/lib/call-redirect.ts";
import { CALL_DESTINATIONS } from "../src/lib/booking-paths.ts";
import { calendarUrlFor } from "../src/lib/consult.ts";

const q = (s) => new URLSearchParams(s);

test("allowed query keys pass through", () => {
  const u = destinationFor("branding", q("interest=branding&utm_source=ig&source=hero"));
  assert.equal(u.searchParams.get("interest"), "branding");
  assert.equal(u.searchParams.get("utm_source"), "ig");
  assert.equal(u.searchParams.get("source"), "hero");
});

test("unknown keys are dropped", () => {
  const u = destinationFor("demo", q("evil=1&redirect=https://x.com&interest=a"));
  assert.equal(u.searchParams.get("evil"), null);
  assert.equal(u.searchParams.get("redirect"), null);
  assert.equal(u.searchParams.get("interest"), "a");
});

test("long values are capped at 100 characters", () => {
  const u = destinationFor("consult", q("utm_campaign=" + "a".repeat(300)));
  assert.equal(u.searchParams.get("utm_campaign").length, 100);
});

test("destination query is merged, not replaced", () => {
  const u = destinationFor("fsbo", q("interest=fsbo"));
  assert.equal(u.searchParams.get("interest"), "fsbo");
});

test("unknown service returns 404", () => {
  assert.equal(destinationFor("nope", q("")), null);
  const res = callResponse("nope", q(""));
  assert.equal(res.status, 404);
});

test("destination host unchanged, 307 redirect", () => {
  for (const [svc, dest] of Object.entries(CALL_DESTINATIONS)) {
    const u = destinationFor(svc, q("interest=x&source=https://evil.com"));
    assert.equal(u.host, new URL(dest).host);
    assert.equal(u.pathname, new URL(dest).pathname);
  }
  const res = callResponse("consult", q("interest=a"));
  assert.equal(res.status, 307);
  assert.equal(new URL(res.headers.get("location")).host, "api.leadconnectorhq.com");
});

test("calendarUrlFor adds interest", () => {
  assert.equal(calendarUrlFor("branding", "branding"), "/call/branding?interest=branding");
  assert.equal(calendarUrlFor("consult", "multi-family"), "/call/multifamily?interest=multi-family");
  assert.equal(calendarUrlFor("consult"), "/call/consult");
});
