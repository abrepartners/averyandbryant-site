import { test } from "node:test";
import assert from "node:assert/strict";
import { estimatedDriveMiles, milesBetween, OFFICE, travelEstimate, travelFeeCents } from "../src/lib/travel.ts";
for (const [miles, cents] of [[0, 0], [30, 0], [31, 9500], [50, 9500], [51, 17500], [90, 17500], [91, 22000], [110, 22000], [111, 35000], [500, 35000]]) {
  test(`travel band at ${miles} miles`, () => assert.equal(travelFeeCents(miles), cents));
}
test("great-circle distance uses miles and drive estimates round after multiplying", () => {
  const a = { latitude: 0, longitude: 0 };
  const b = { latitude: 0, longitude: 1 };
  assert.ok(Math.abs(milesBetween(a, b) - 69.0934) < 0.001);
  assert.equal(estimatedDriveMiles(a, b), 83);
  assert.equal(milesBetween(OFFICE, OFFICE), 0);
  assert.deepEqual(travelEstimate(OFFICE), { miles: 0, feeCents: 0 });
  assert.equal(milesBetween(a, b), milesBetween(b, a));
});
