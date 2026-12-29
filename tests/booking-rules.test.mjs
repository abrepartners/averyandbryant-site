import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import ts from "typescript";
import { answerErrors, blankBooking, COVERAGE, coverageKey, hasVideo, HEARD_OPTIONS, money, noteLines, orderLines, PACKAGE_NAMES, readBooking, resolveOrderItems, suggestFor, totalCents } from "../src/lib/booking-rules.ts";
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
  assert.deepEqual(answerErrors(state(), 2), { addressText: "Add the address so we can find the home.", access: "Pick one. You can change it later.", occupancy: "Pick one so we know what to expect.", flexible: "Pick one." });
  assert.deepEqual(answerErrors(state(), 3), { fullName: "Add your name.", email: "Add an email we can confirm to.", phone: "Add a 10-digit phone number.", heard: "Pick one." });
  assert.deepEqual(answerErrors(state({ fullName: "Sample Client", email: "sample@example.com", phone: "+1 (501) 555-0100", heard: "Google" }), 3), {});
  assert.equal(money(15000), "$150");
  assert.equal(money(15050), "$150.50");
});

test("flexible is required for both occupied and vacant homes", () => {
  for (const occupancy of ["Empty", "Lived in"]) {
    const home = state({ addressText: "500 Woodlane St", access: "Lockbox", occupancy });
    assert.deepEqual(answerErrors(home, 2), { flexible: "Pick one." });
    for (const flexible of ["Yes", "No"]) assert.deepEqual(answerErrors({ ...home, flexible }, 2), {});
  }
});

test("hasVideo includes packages, the add-on and either single video, but not reels", () => {
  for (const patch of [
    { packageName: takeover }, { packageName: domination, video: true },
    { picks: [{ key: "video", option: "60 seconds" }] },
    { picks: [{ key: "video", option: "90 to 120 seconds" }] },
  ]) assert.equal(hasVideo(state(patch)), true);
  for (const patch of [{}, { packageName: launch }, { packageName: domination }, { picks: [{ key: "reel", option: "Reel" }] }]) {
    assert.equal(hasVideo(state(patch)), false);
  }
});

test("noteLines makes the exact vacant home block with codes and video", () => {
  const answers = state({ occupancy: "Empty", access: "Lockbox", accessDetail: "4821", gateCode: "7788", video: true,
    note: "Hidden pantry", music: "Upbeat acoustic", heard: "Realtor", referral: "Agent Sample", flexible: "Yes" });
  assert.equal(noteLines(answers, { codes: true }).join("\n"), [
    "Booking form answers:",
    "Vacant or occupied: Vacant",
    "How we get in: Lockbox, code 4821",
    "Gated community code: 7788",
    "Square footage: 2,000",
    "What to capture or anything we should know: Hidden pantry",
    "Video music: Upbeat acoustic",
    "How did you hear about us: Realtor (Agent Sample)",
    "Scheduling flexible: Yes",
  ].join("\n"));
  const backup = noteLines(answers, { codes: false }).join("\n");
  assert.equal(backup, noteLines(answers, { codes: true }).join("\n")
    .replace("Lockbox, code 4821", "Lockbox, code on the Aryeo order")
    .replace("Gated community code: 7788", "Gated community code: On the Aryeo order"));
  for (const code of ["4821", "7788"]) assert.ok(!backup.includes(code));
});

test("noteLines makes the exact occupied home block without optional lines", () => {
  const answers = state({ occupancy: "Lived in", access: "Someone meets us", accessDetail: "Agent Sample 5015550100",
    heard: "Booked before", flexible: "No", music: "Hidden without video", referral: "Hidden without Realtor or Other" });
  assert.deepEqual(noteLines(answers, { codes: true }), [
    "Booking form answers:",
    "Vacant or occupied: Occupied",
    "How we get in: Someone meets us: Agent Sample 5015550100",
    "Gated community code: None given",
    "Square footage: 2,000",
    "How did you hear about us: Booked before",
    "Scheduling flexible: No",
  ]);
  assert.equal(noteLines(answers, { codes: false })[2], "How we get in: Someone meets us");
});

test("blank optional answers use the exact fallbacks", () => {
  for (const [access, expected] of [["Lockbox", "Lockbox, code to come"], ["Door code", "Door code to come"], ["Someone meets us", "Someone meets us"]]) {
    const answers = state({ occupancy: "Empty", access, packageName: takeover, heard: "Other", flexible: "Yes",
      accessDetail: " \t ", gateCode: "\n", music: "  ", note: "\n\t", referral: " " });
    assert.deepEqual(noteLines(answers, { codes: true }), [
      "Booking form answers:", "Vacant or occupied: Vacant", `How we get in: ${expected}`,
      "Gated community code: None given", "Square footage: 2,000", "Video music: No preference",
      "How did you hear about us: Other", "Scheduling flexible: Yes",
    ]);
    assert.deepEqual(noteLines(answers, { codes: false }), [
      "Booking form answers:", "Vacant or occupied: Vacant", `How we get in: ${access}`,
      "Gated community code: None given", "Square footage: 2,000", "Video music: No preference",
      "How did you hear about us: Other", "Scheduling flexible: Yes",
    ]);
  }
  const door = state({ access: "Door code", accessDetail: "4821" });
  assert.equal(noteLines(door, { codes: true })[2], "How we get in: Door code 4821");
  assert.equal(noteLines(door, { codes: false })[2], "How we get in: Door code, code on the Aryeo order");
});

test("noteLines collapses all free text to one line per answer", () => {
  const answers = state({ occupancy: "Empty", access: "Lockbox", accessDetail: " 48\n\t21 ", gateCode: "77\r\n88",
    video: true, note: " Hidden\r\npantry  and\t fire pit ", music: " Upbeat\n  acoustic ", heard: "Other", referral: " Agent\n Sample ", flexible: "No" });
  assert.deepEqual(noteLines(answers, { codes: true }), [
    "Booking form answers:", "Vacant or occupied: Vacant", "How we get in: Lockbox, code 48 21",
    "Gated community code: 77 88", "Square footage: 2,000", "What to capture or anything we should know: Hidden pantry and fire pit",
    "Video music: Upbeat acoustic", "How did you hear about us: Other (Agent Sample)", "Scheduling flexible: No",
  ]);
  assert.ok(noteLines(answers, { codes: false }).every((line) => !/[\r\n\t]| {2}/.test(line)));
  assert.equal(noteLines({ ...answers, access: "Someone meets us", accessDetail: " Agent\n  Sample " }, { codes: true })[2], "How we get in: Someone meets us: Agent Sample");
});

test("new answers round-trip, enforce types and cap lengths", () => {
  const answers = state({ accessDetail: "4821", gateCode: "7788", music: "Upbeat acoustic", heard: "Realtor", referral: "Agent Sample" });
  assert.deepEqual(readBooking(JSON.parse(JSON.stringify(answers))), answers);
  for (const [field, max] of [["accessDetail", 80], ["gateCode", 40], ["music", 150], ["referral", 100]]) {
    assert.equal(readBooking(state({ [field]: "a".repeat(max + 1) }))[field], "a".repeat(max));
  }
  for (const field of ["accessDetail", "gateCode", "music", "heard", "referral"]) {
    for (const value of [null, undefined, 123, true, [], {}]) assert.equal(readBooking(state({ [field]: value })), null);
    const older = state();
    delete older[field];
    assert.equal(readBooking(older), null);
  }
  assert.equal(readBooking(state({ heard: "Unknown source" })), null);
  for (const heard of ["", ...HEARD_OPTIONS]) assert.equal(readBooking(state({ heard })).heard, heard);
});

// Exercise the component's real expressions without a browser or live actions.
const componentSource = ts.createSourceFile("booking-steps.tsx", readFileSync(new URL("../src/components/booking-steps.tsx", import.meta.url), "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
function componentCalls(name) {
  const calls = [];
  function visit(node) {
    if (ts.isCallExpression(node) && node.expression.getText(componentSource) === name) calls.push(node.getText(componentSource));
    ts.forEachChild(node, visit);
  }
  visit(componentSource);
  return calls;
}

test("client storage omits both code fields and restores old tabs with blanks", () => {
  const saves = componentCalls("sessionStorage.setItem");
  const restores = componentCalls("readBooking");
  assert.equal(saves.length, 1);
  assert.equal(restores.length, 1);
  const answers = state({ access: "Lockbox", accessDetail: "4821", gateCode: "7788", music: "Acoustic", heard: "Other", referral: "Agent Sample", note: "Hidden pantry" });
  let stored;
  runInNewContext(saves[0], { answers, initialPackage: launch, STORAGE_KEY: "ab-booking-v1", sessionStorage: {
    setItem(key, value) { assert.equal(key, "ab-booking-v1"); stored = value; },
  } });
  for (const code of ["4821", "7788"]) assert.ok(!stored.includes(code));
  const persisted = JSON.parse(stored);
  assert.equal(Object.hasOwn(persisted, "accessDetail"), false);
  assert.equal(Object.hasOwn(persisted, "gateCode"), false);
  assert.deepEqual({ ...persisted, accessDetail: answers.accessDetail, gateCode: answers.gateCode }, { ...answers, initialPackage: launch });
  const restore = (saved) => runInNewContext(restores[0], { saved, readBooking });
  const blanks = { accessDetail: "", gateCode: "", music: "", heard: "", referral: "" };
  assert.deepEqual(restore(persisted), { ...answers, accessDetail: "", gateCode: "" });
  assert.deepEqual(restore(answers), { ...answers, accessDetail: "", gateCode: "" });
  const older = { ...answers };
  for (const field of Object.keys(blanks)) delete older[field];
  assert.deepEqual(restore(older), { ...answers, ...blanks });
  assert.equal(restore(null), null);
  assert.equal(restore({ ...older, heard: "Unknown source" }), null);
});

test("tracking calls keep only step, suggestion kind and handoff status", () => {
  const events = [];
  const answers = state({ step: 3, accessDetail: "4821", gateCode: "7788", music: "Acoustic", heard: "Other", referral: "Agent Sample" });
  for (const call of componentCalls("track")) runInNewContext(call, {
    answers, suggestion: { kind: "video" }, track: (event, params) => events.push([event, JSON.parse(JSON.stringify(params))]),
  });
  assert.deepEqual(events, [
    ["booking_step_view", { step: 3 }], ["booking_suggestion_shown", { kind: "video" }], ["booking_suggestion_added", { kind: "video" }],
    ["booking_step_done", { step: 2 }], ["booking_step_done", { step: 2 }], ["booking_step_done", { step: 1 }],
    ["booking_step_done", { step: 3 }], ["booking_handoff", { result: "start" }],
  ]);
});
