import { test } from "node:test";
import assert from "node:assert/strict";
import { answerErrors, blankBooking, COVERAGE, coverageKey, money, orderLines, PACKAGE_NAMES, readBooking, resolveOrderItems, suggestFor, totalCents } from "../src/lib/booking-rules.ts";
const [launch, domination, takeover] = PACKAGE_NAMES;
const tiers = (prefix, base) => [
  { min: 0, max: 3500, price: base, variantId: `${prefix}-small` },
  { min: 3501, max: 5500, price: base + 10000, variantId: `${prefix}-medium` },
  { min: 5501, max: 10000, price: base + 20000, variantId: `${prefix}-large` },
];
const option = (label, price, variantId = label) => ({ label, price, variantId });
const prices = {
  packages: PACKAGE_NAMES.map((name, i) => ({ name, tiers: tiers(`package-${i}`, [30000, 55000, 90000][i]) })),
  singles: [
    { key: "photos", label: "Listing Photography", tiers: null, options: [option("25 photos", 20000), option("40 photos", 25000), option("55 photos", 30000)] },
    { key: "video", label: "Cinematic Property Video", tiers: null, options: [option("30 to 60 seconds", 25000), option("90 to 120 seconds", 40000)] },
    { key: "floorPlan", label: "2D Floor Plan", tiers: tiers("floor", 8000), options: [] },
    { key: "reel", label: "Social Listing Reel", tiers: null, options: [option("Reel", 18000)] },
    { key: "drone", label: "Aerial Drone Photos + Video", tiers: null, options: [option("Drone", 16000)] },
  ],
  addons: { video: option("Video", 25000), twilight: option("Twilight", 12000), rush: option("Rush", 9000), staging: option("Room", 5000) },
};
const state = (patch = {}) => ({ ...blankBooking(), ...patch });

test("package suggestions use live differences and exact copy", () => {
  const first = suggestFor(state({ packageName: launch }), prices);
  assert.equal(first.kind, "upgrade");
  assert.equal(first.to, domination);
  assert.equal(first.title, "Step up to Domination for $250 more");
  assert.equal(first.body, "A reel alone is $180. This adds a reel, the 3D tour, drone video, more photos and a dusk image.");
  const second = suggestFor(state({ packageName: domination }), prices);
  assert.equal(second.kind, "video");
  assert.equal(second.title, "Add the cinematic video, $250");
  assert.equal(suggestFor(state({ packageName: takeover }), prices), null);
});

test("Domination plus video suggests Takeover only at a positive difference", () => {
  const selection = state({ packageName: domination, video: true });
  assert.equal(suggestFor(selection, prices).title, "Get Takeover for $100 more");
  for (const price of [35000, 45000]) {
    const changed = { ...prices, addons: { ...prices.addons, video: option("Video", price) } };
    assert.equal(suggestFor(selection, changed), null);
  }
});

test("single service upgrade covers all picks and has the right savings copy", () => {
  const picks = [{ key: "photos", option: "25 photos" }, { key: "floorPlan", option: "" }];
  const selection = state({ picks });
  assert.equal(suggestFor(selection, prices).title, "For $20 more, get the Listing Launch Kit");
  for (const [price, title] of [[28000, "Listing Launch Kit has all of this for the same price"], [27000, "Listing Launch Kit has all of this for $10 less"], [39000, "For $110 more, get the Listing Launch Kit"]]) {
    const changed = { ...prices, packages: [{ name: launch, tiers: tiers("launch", price) }] };
    assert.equal(suggestFor(selection, changed).title, title);
  }
  const changed = { ...prices, packages: [{ name: launch, tiers: tiers("launch", 39001) }] };
  assert.equal(suggestFor(selection, changed), null);
});

test("uncovered picks and paid extras cannot be promised by a package", () => {
  assert.equal(coverageKey({ key: "video", option: "60 to 90 seconds" }), "video");
  assert.equal(coverageKey({ key: "video", option: "90 to 120 seconds" }), "long-video");
  for (const pick of [{ key: "photos", option: "55 photos" }, { key: "video", option: "90 to 120 seconds" }, { key: "missing", option: "" }]) {
    assert.equal(suggestFor(state({ picks: [pick] }), prices), null);
  }
  const picks = [{ key: "photos", option: "25 photos" }, { key: "floorPlan", option: "" }];
  for (const extra of [{ rush: true }, { twilight: true }, { rooms: 4, occupancy: "Empty" }]) {
    assert.equal(suggestFor(state({ picks, ...extra }), prices), null);
  }
  assert.ok(!COVERAGE[launch].includes("drone"));
  assert.ok(COVERAGE[domination].includes("drone"));
  assert.ok(!COVERAGE[takeover].includes("photos-55"));
});

test("empty home offers staging except when already covered", () => {
  for (const packageName of ["", launch, domination]) {
    const offer = suggestFor(state({ packageName, occupancy: "Empty", step: 2 }), prices);
    assert.equal(offer.kind, "staging");
    assert.equal(offer.title, "Stage the empty rooms, $50 each");
  }
  assert.equal(suggestFor(state({ packageName: takeover, occupancy: "Empty", step: 2 }), prices), null);
  assert.equal(suggestFor(state({ occupancy: "Lived in", step: 2 }), prices), null);
  for (const [rooms, button] of [[0, "Add a room"], [1, "1 room added. Tap for one more"], [3, "3 rooms added. Tap for one more"], [4, "4 rooms added. Tap for none"]]) {
    assert.equal(suggestFor(state({ occupancy: "Empty", step: 2, rooms }), prices).button, button);
  }
});

for (const [sqft, packagePrice, floorPrice] of [[2000, 30000, 8000], [4000, 40000, 18000], [6000, 50000, 28000]]) {
  test(`lines and total use the ${sqft} sq ft tier and never include travel`, () => {
    const selected = state({ sqft, packageName: launch, rush: true, twilight: true, occupancy: "Empty", rooms: 2,
      matched: { feeCents: 35000 }, addressChecked: true });
    const lines = orderLines(selected, prices);
    assert.deepEqual(lines.map(({ id, cents, removable }) => ({ id, cents, removable })), [
      { id: "package", cents: packagePrice, removable: true }, { id: "twilight", cents: 12000, removable: true },
      { id: "rush", cents: 9000, removable: true }, { id: "staging", cents: 10000, removable: true },
    ]);
    assert.equal(totalCents(selected, prices), packagePrice + 31000);
    const single = state({ sqft, picks: [{ key: "floorPlan", option: "" }, { key: "photos", option: "40 photos" }] });
    assert.equal(totalCents(single, prices), floorPrice + 25000);
    assert.equal(resolveOrderItems(single, prices)[0].product_variant_id, `floor-${sqft === 2000 ? "small" : sqft === 4000 ? "medium" : "large"}`);
  });
}

test("switching to Takeover drops separate video and staging without losing paid extras", () => {
  const selection = state({ packageName: domination, video: true, occupancy: "Empty", rooms: 3, rush: true });
  assert.deepEqual(orderLines(selection, prices).map((line) => line.id), ["package", "video", "rush", "staging"]);
  assert.deepEqual(orderLines({ ...selection, packageName: takeover }, prices).map((line) => line.id), ["package", "rush"]);
  assert.equal(totalCents({ ...selection, packageName: takeover }, prices), 99000);
  assert.ok(!orderLines({ ...selection, occupancy: "Lived in" }, prices).some((line) => line.id === "staging"));
});

test("missing live add-ons and missing size tiers suppress offers", () => {
  const missing = { ...prices, addons: {} };
  assert.equal(suggestFor(state({ packageName: domination }), missing), null);
  assert.equal(suggestFor(state({ occupancy: "Empty", step: 2 }), missing), null);
  assert.equal(suggestFor(state({ sqft: 11000, packageName: launch }), prices), null);
  assert.equal(suggestFor(state({ sqft: 499, packageName: launch }), prices), null);
  assert.deepEqual(orderLines(state({ sqft: 11000, packageName: launch }), prices), []);
});

test("resolution rejects unknown, duplicate and mutually exclusive picks", () => {
  for (const patch of [
    {}, { packageName: "Unknown" }, { packageName: launch, picks: [{ key: "photos", option: "25 photos" }] },
    { picks: [{ key: "photos", option: "25 photos" }, { key: "photos", option: "40 photos" }] },
    { picks: [{ key: "floorPlan", option: "forged label" }] }, { picks: [{ key: "photos", option: "forged label" }] },
    { packageName: launch, sqft: 10001 }, { packageName: launch, rooms: 5 },
  ]) assert.throws(() => resolveOrderItems(state(patch), prices));
  assert.throws(() => resolveOrderItems(state({ packageName: launch, rush: true }), { ...prices, addons: {} }));
});

test("rooms resolve as quantity and client-supplied IDs and prices are ignored", () => {
  const selection = readBooking({ ...state({ packageName: launch, occupancy: "Empty", rooms: 4 }), variantId: "forged", price: 1 });
  const items = resolveOrderItems(selection, prices);
  assert.deepEqual(items, [{ product_variant_id: "package-0-small", quantity: 1 }, { product_variant_id: "Room", quantity: 4 }]);
  assert.ok(!("variantId" in selection));
  assert.ok(!("price" in selection));
});

test("persisted answers are bounded and malformed payloads are refused", () => {
  assert.equal(readBooking(null), null);
  assert.equal(readBooking({}), null);
  assert.equal(readBooking(state({ picks: [null] })), null);
  assert.equal(readBooking(state({ video: "true" })), null);
  assert.equal(readBooking(state({ access: "secret code" })), null);
  const restored = readBooking(state({ note: "a".repeat(500), addressText: "b".repeat(250), step: 3 }));
  assert.equal(restored.note.length, 300);
  assert.equal(restored.addressText.length, 200);
  assert.equal(restored.step, 3);
});

test("required field copy, phone normalization and fractional totals", () => {
  assert.deepEqual(answerErrors(state(), 2), { addressText: "Add the address so we can find the home.", access: "Pick one. You can change it later.", occupancy: "Pick one so we know what to expect." });
  assert.deepEqual(answerErrors(state(), 3), { fullName: "Add your name.", email: "Add an email we can confirm to.", phone: "Add a 10-digit phone number." });
  assert.deepEqual(answerErrors(state({ fullName: "Sample Client", email: "sample@example.com", phone: "+1 (501) 555-0100" }), 3), {});
  assert.equal(money(15000), "$150");
  assert.equal(money(15050), "$150.50");
});
