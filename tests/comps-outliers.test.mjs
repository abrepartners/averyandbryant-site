import { test } from "node:test";
import assert from "node:assert/strict";
import { selectComps } from "../src/lib/lookup/comps.ts";
import { estimateFromComps } from "../src/lib/home-math.ts";

const home = { sqft: null, beds: null, baths: null };
const comp = (ppsf, overrides = {}) => ({
  street: "Fixture Ln", city: "Little Rock", lat: 34.7464, lon: -92.288,
  propertyType: "Single Family", beds: 3, baths: 2, sqft: 2000,
  yearBuilt: 2000, salePrice: ppsf * 2000, saleDate: "2026-11-01",
  ...overrides,
});
const pick = (comps) => selectComps({
  source: "RentCast", fetchedAt: "2026-12-01T18:00:00Z",
  subject: { lat: 34.7464, lon: -92.288, label: "Fixture" },
  comps, totalCount: null, estimate: null,
}, home);

test("junk floors remove tiny sales and excessive price per square foot before tiers", () => {
  const s = pick([
    comp(150), comp(150), comp(150),
    comp(100, { salePrice: 1398 }), comp(100, { salePrice: 5907 }),
    comp(100, { salePrice: 850000, sqft: 1314 }), comp(39),
    comp(100, { salePrice: 19999, sqft: 400 }),
  ]);
  assert.equal(s.tier, 1);
  assert.equal(s.comps.length, 3);
  assert.ok(s.comps.every((c) => c.ppsf === 150));
  assert.doesNotMatch(s.message, /left out/);
});

test("junk boundaries remain eligible", () => {
  assert.equal(pick([comp(40), comp(600), comp(50, { sqft: 400, salePrice: 20000 })]).comps.length, 3);
});

test("trim removes low and high outliers and the range uses only kept comps", () => {
  const s = pick([comp(66), comp(150), comp(150), comp(150), comp(300)]);
  assert.equal(s.tier, 1);
  assert.deepEqual(s.comps.map((c) => c.ppsf), [150, 150, 150]);
  assert.match(s.message, /We left out 2 sales priced far above or below the rest for their size\./);
  const result = estimateFromComps(2000, s.comps.map((c) => ({ price: c.salePrice, sqft: c.sqft })), 0);
  assert.equal(result.range.low, 300000);
  assert.equal(result.range.high, 300000);
});

test("three hits are not trimmed", () => {
  const s = pick([comp(66), comp(150), comp(150)]);
  assert.equal(s.tier, 1);
  assert.equal(s.comps.length, 3);
  assert.doesNotMatch(s.message, /left out/);
});

test("trim leaving too few falls through to the next tier", () => {
  const s = pick([comp(40), comp(150), comp(150), comp(600),
    comp(150, { lat: 34.7464 + 1.5 / 69.05 }),
  ]);
  assert.equal(s.tier, 2);
  assert.equal(s.comps.length, 3);
  assert.match(s.message, /left out 2 sales/);
});

test("widest tier reports the retained count when trimming leaves too few", () => {
  const s = pick([comp(40), comp(150), comp(150), comp(600)]);
  assert.equal(s.tier, null);
  assert.equal(s.comps.length, 2);
  assert.match(s.message, /only 2 matching sales/);
  assert.match(s.message, /left out 2 sales/);
});

test("trim includes threshold values and uses the median of an even set", () => {
  const s = pick([comp(65), comp(90), comp(110), comp(150)]);
  assert.equal(s.comps.length, 4);
  assert.doesNotMatch(s.message, /left out/);
});

test("bracketing adds larger sales within 30 percent and rejects outliers and wrong windows", () => {
  const comps = [comp(150, { sqft: 1800, salePrice: 270000 }), comp(150, { sqft: 1900, salePrice: 285000 }), comp(150, { sqft: 1950, salePrice: 292500 }),
    comp(150, { sqft: 2500, salePrice: 375000, street: "Larger" }),
    comp(500, { sqft: 2500, salePrice: 1250000, street: "Outlier" }),
    comp(150, { sqft: 2700, salePrice: 405000, street: "Too large" }),
    comp(150, { sqft: 2500, salePrice: 375000, street: "Too far", lat: 35 }),
    comp(150, { sqft: 2500, salePrice: 375000, street: "Too old", saleDate: "2024-01-01" })];
  const s = selectComps({ source: "RentCast", fetchedAt: "2026-12-01", subject: { lat: 34.7464, lon: -92.288, label: "Fixture" }, comps, totalCount: null, estimate: null }, { sqft: 2000, beds: 3, baths: 2 });
  assert.equal(s.tier, 1);
  assert.equal(s.comps.length, 4);
  assert.ok(s.comps.some((c) => c.street === "Larger"));
});
