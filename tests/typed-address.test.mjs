import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { cleanTyped, guessAddress, typedDisplay, typedHome } from "../src/lib/typed-address.ts";

const typed = { street: "7 Brand New Build Trail", city: "Little Rock", zip: "72223" };
const centers = { "72223": [34.791, -92.495] };

for (const [text, expected] of [
  ["7 Brand New Build Trail, Little Rock, AR 72223", typed],
  ["7 Brand New Build Trail Little Rock AR 72223", { street: "7 Brand New Build Trail Little Rock AR 72223", city: "", zip: "72223" }],
  ["7 Brand New Build Trail, Little Rock, AR", { ...typed, zip: "" }],
  ["Lot 14 Ridge Road, Benton AR 72019", { street: "Lot 14 Ridge Road", city: "Benton", zip: "72019" }],
  ["", { street: "", city: "", zip: "" }],
  [" 7  Brand New Build Trail,  AR 72223 ", { ...typed, city: "" }],
  ["12345 Old Road, Benton Arkansas 72019", { street: "12345 Old Road", city: "Benton", zip: "72019" }],
]) test(`guessAddress: ${text || "empty text"}`, () => assert.deepEqual(guessAddress(text), expected));

test("guessAddress tolerates non-text input", () => {
  for (const value of [null, undefined, 42, {}]) assert.deepEqual(guessAddress(value), { street: "", city: "", zip: "" });
});

test("cleanTyped trims and collapses spaces, keeping only typed fields", () => {
  assert.deepEqual(cleanTyped({ street: " 7  Brand New Build Trail ", city: " Little  Rock ", zip: " 72223 ", latitude: 0 }), typed);
  for (const [street, city] of [["123", "AB"], ["a".repeat(120), "b".repeat(60)]]) {
    assert.deepEqual(cleanTyped({ street, city, zip: "72223" }), { street, city, zip: "72223" });
  }
  assert.equal(typedDisplay(typed), "7 Brand New Build Trail, Little Rock, AR 72223");
});

test("cleanTyped rejects missing fields, invalid lengths, ZIPs and control characters", () => {
  for (const value of [null, undefined, [], {}, "address", { ...typed, street: 7 },
    { ...typed, street: "ab" }, { ...typed, street: "a".repeat(121) }, { ...typed, city: "a" }, { ...typed, city: "a".repeat(61) },
    ...["", "7222", "722230", "72223-1234", "72 223", "abcde", 72223].map((zip) => ({ ...typed, zip })),
  ]) assert.equal(cleanTyped(value), null);
  for (const field of ["street", "city", "zip"]) for (const control of ["\n", "\r", "\t", "\0", "\u007f", "\u0085"]) {
    assert.equal(cleanTyped({ ...typed, [field]: typed[field] + control }), null);
  }
});

test("typedHome uses the ZIP center and splits only a numeric leading token", () => {
  const home = { street_number: "7", street_name: "Brand New Build Trail", city: "Little Rock", state_or_province: "AR",
    postal_code: "72223", country: "US", latitude: 34.791, longitude: -92.495 };
  assert.deepEqual(typedHome(typed, centers), home);
  assert.deepEqual(typedHome({ ...typed, street: "7B Brand New Build Trail" }, centers), { ...home, street_number: "7B" });
  for (const street of ["Lot 14 Ridge Road", "7BB Brand New Build Trail", "7-9 Brand New Build Trail"]) {
    assert.deepEqual(typedHome({ ...typed, street }, centers), { ...home, street_number: "", street_name: street });
  }
  assert.equal(typedHome({ ...typed, zip: "99999" }, centers), null);
  assert.equal(typedHome(typed, { "72223": [NaN, -92.495] }), null);
});

test("the bundled table has 72223 and 615 finite Arkansas ZIP centers", () => {
  const table = JSON.parse(readFileSync(new URL("../data/ar-zip-centers.json", import.meta.url), "utf8"));
  assert.deepEqual(table["72223"], centers["72223"]);
  assert.equal(Object.keys(table).length, 615);
  for (const [zip, point] of Object.entries(table)) {
    assert.match(zip, /^\d{5}$/);
    assert.equal(point.length, 2, zip);
    assert.ok(point.every(Number.isFinite), zip);
    assert.ok(point[0] >= 33 && point[0] <= 36.5, zip);
    assert.ok(point[1] >= -94.62 && point[1] <= -89.64, zip);
  }
});
