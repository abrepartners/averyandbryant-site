// Unit tests for src/lib/home-math.ts. Run: npm test (node --test, Node 22.6+
// strips the TypeScript types itself; no test framework is installed).
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  parseNumber,
  median,
  estimateFromComps,
  netProceeds,
  transferTax,
  principalAndInterest,
  monthlyPayment,
  comfortableHousing,
} from "../src/lib/home-math.ts";

const close = (a, b, eps = 0.005) =>
  assert.ok(Math.abs(a - b) <= eps, `${a} is not within ${eps} of ${b}`);

test("parseNumber reads money and flags letters", () => {
  assert.equal(parseNumber("412,000"), 412000);
  assert.equal(parseNumber("$455,000"), 455000);
  assert.equal(parseNumber(" 6.5% "), 6.5);
  assert.equal(parseNumber(".5"), 0.5);
  assert.equal(parseNumber(""), null);
  assert.ok(Number.isNaN(parseNumber("abc")));
  assert.ok(Number.isNaN(parseNumber("12a")));
  assert.ok(Number.isNaN(parseNumber("1.2.3")));
  assert.ok(Number.isNaN(parseNumber("-5")));
  assert.equal(parseNumber("-5", true), -5);
  assert.equal(parseNumber("+5%", true), 5);
});

test("median of even and odd sets", () => {
  assert.equal(median([3, 1, 2]), 2);
  assert.equal(median([4, 1, 3, 2]), 2.5);
});

// The user test set: home 3,500 sq ft, four comps.
const comps = [
  { price: 412000, sqft: 3300 },
  { price: 455000, sqft: 3650 },
  { price: 389000, sqft: 3100 },
  { price: 470000, sqft: 3800 },
];

test("comps: price per sq ft, low/mid/high and the range (hand computed)", () => {
  const r = estimateFromComps(3500, comps, 0);
  close(r.used[0].ppsf, 124.8485, 0.0001); // 412000 / 3300
  close(r.used[1].ppsf, 124.6575, 0.0001); // 455000 / 3650
  close(r.used[2].ppsf, 125.4839, 0.0001); // 389000 / 3100
  close(r.used[3].ppsf, 123.6842, 0.0001); // 470000 / 3800
  assert.ok(r.range);
  close(r.range.lowPpsf, 123.6842, 0.0001);
  close(r.range.highPpsf, 125.4839, 0.0001);
  close(r.range.midPpsf, (124.6575 + 124.8485) / 2, 0.0001); // 124.7530
  // 123.6842 x 3500 = 432,894.7 -> 433,000
  assert.equal(r.range.low, 433000);
  // 124.7530 x 3500 = 436,635.6 -> 437,000
  assert.equal(r.range.mid, 437000);
  // 125.4839 x 3500 = 439,193.5 -> 439,000
  assert.equal(r.range.high, 439000);
  assert.deepEqual(r.warnings, []);
  assert.ok(r.used.every((u) => u.flags.length === 0));
});

test("comps: condition adjustment moves every figure by the same percent", () => {
  const r = estimateFromComps(3500, comps, 5);
  // 436,635.6 x 1.05 = 458,467.3 -> 458,000
  assert.equal(r.range.mid, 458000);
  const down = estimateFromComps(3500, comps, -5);
  // 436,635.6 x 0.95 = 414,803.8 -> 415,000
  assert.equal(down.range.mid, 415000);
});

test("comps: one comp gives no range and says why", () => {
  const r = estimateFromComps(3500, [{ price: 412000, sqft: 3300 }], 0);
  assert.equal(r.range, null);
  assert.equal(r.used.length, 1);
  assert.match(r.warnings.join(" "), /at least 3/);
});

test("comps: zeros are skipped with a reason, not divided by", () => {
  const r = estimateFromComps(
    3500,
    [...comps.slice(0, 2), { price: 389000, sqft: 0 }, { price: 0, sqft: 3800 }],
    0,
  );
  assert.equal(r.used.length, 2);
  assert.equal(r.skipped.length, 2);
  assert.equal(r.range, null);
});

test("comps: missing home size gives no range", () => {
  const r = estimateFromComps(null, comps, 0);
  assert.equal(r.range, null);
  assert.match(r.warnings.join(" "), /square feet/);
});

test("comps: far-off comps, old sales and size gaps get gentle flags", () => {
  const r = estimateFromComps(
    3500,
    [...comps.slice(0, 3), { price: 900000, sqft: 2000, months: 9 }],
    0,
  );
  const odd = r.used[3];
  assert.ok(odd.flags.some((f) => /far from the others/.test(f)));
  assert.ok(odd.flags.some((f) => /6 months/.test(f)));
  assert.ok(odd.flags.some((f) => /20%/.test(f)));
  assert.ok(r.warnings.some((w) => /far apart/.test(w)));
});

test("transfer tax: $3.30 per $1,000 or part of one", () => {
  close(transferTax(437000, 3.3), 437 * 3.3); // 1,442.10
  close(transferTax(437001, 3.3), 438 * 3.3); // rounds the part up
  assert.equal(transferTax(437000, null), 0);
});

test("net proceeds: selling it yourself vs with a listing agent", () => {
  const base = {
    salePrice: 437000,
    payoff: 180000,
    buyerAgentPct: 0,
    listingAgentPct: 0,
    closingPct: 1,
    transferRatePerThousand: 3.3,
    transferSharePct: 50,
  };
  const own = netProceeds(base);
  // 437,000 - 180,000 - 4,370 closing - 721.05 tax (437 x 3.30 / 2)
  close(own.closing, 4370);
  close(own.transferTax, 721.05);
  close(own.net, 251908.95);
  const agent = netProceeds({ ...base, listingAgentPct: 2.5 });
  close(agent.listingAgent, 10925);
  close(agent.net, 251908.95 - 10925);
  const buyerSide = netProceeds({ ...base, buyerAgentPct: 2 });
  close(buyerSide.buyerAgent, 8740);
});

test("payment: 285,000, 5% down, 6.5%, 30 years (standard formula)", () => {
  // L = 270,750; r = 0.065 / 12; n = 360
  const r = 0.065 / 12;
  const expected = (270750 * r) / (1 - Math.pow(1 + r, -360));
  close(expected, 1711.32, 0.01); // checked with 40-digit Decimal: 1711.3242
  close(principalAndInterest(270750, 6.5, 30), expected, 1e-9);
  const p = monthlyPayment({
    price: 285000,
    downPct: 5,
    ratePct: 6.5,
    years: 30,
    taxPct: 1,
    insuranceYear: 1800,
    pmiPct: 0.5,
    hoaMonth: 0,
  });
  assert.equal(p.loan, 270750);
  assert.equal(p.down, 14250);
  close(p.tax, 237.5); // 285,000 x 1% / 12
  close(p.insurance, 150); // 1,800 / 12
  assert.equal(p.pmiApplies, true);
  close(p.pmi, 112.8125); // 270,750 x 0.5% / 12
  close(p.total, expected + 237.5 + 150 + 112.8125);
});

test("payment: no mortgage insurance at 20% down, zero rate divides evenly", () => {
  const p = monthlyPayment({
    price: 300000,
    downPct: 20,
    ratePct: 0,
    years: 30,
    taxPct: 0,
    insuranceYear: 0,
    pmiPct: 0.5,
    hoaMonth: 50,
  });
  assert.equal(p.pmiApplies, false);
  assert.equal(p.pmi, 0);
  close(p.principalInterest, 240000 / 360);
  close(p.total, 240000 / 360 + 50);
});

test("28% guideline", () => {
  close(comfortableHousing(90000), 2100);
});
