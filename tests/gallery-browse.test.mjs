import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { browseItems, normalizeStreet, rankItems } from "../src/lib/gallery-browse.ts";

function item(id, street, overrides = {}) {
  return {
    id,
    street,
    city: "Little Rock",
    cat: "residential-listing",
    label: "Residential",
    hero: "/sample.jpg",
    thumb: "/sample.jpg",
    beds: null,
    baths: null,
    sqft: null,
    count: 10,
    tour: "",
    ...overrides,
  };
}

function streetName(entry) {
  return normalizeStreet(entry.street).replace(/^\d+[a-z]?\s+/, "");
}

function assertNoNeighbors(items) {
  for (let i = 1; i < items.length; i += 1) {
    const street = streetName(items[i]);
    if (street) assert.notEqual(street, streetName(items[i - 1]));
  }
}

test("same home with and without Road keeps the larger count in its file position", () => {
  const small = item("small", "30 Mountain Brook");
  const other = item("other", "1 Oak Lane");
  const large = item("large", "30 Mountain Brook Road", { count: 40 });
  const tie = item("tie", "30 Mountain Brook Rd", { count: 40 });
  assert.deepEqual(browseItems([small, other, large, tie]), [other, large]);
});

test("home grouping normalizes city, punctuation, spacing and units across categories", () => {
  const first = item("first", " 30  Mountain Brook Rd., Apt. #2-B ", { city: " LITTLE  ROCK. " });
  const duplicate = item("duplicate", "30 Mountain Brook", { cat: "builder-new-construction" });
  const otherCity = item("other-city", "30 Mountain Brook", { city: "Benton" });
  assert.deepEqual(browseItems([first, duplicate, otherCity]), [first, otherCity]);
});

test("all listed street types normalize with short, long and missing suffixes", () => {
  for (const type of ["road", "rd", "drive", "dr", "street", "st", "lane", "ln", "court", "ct", "cove", "cv", "circle", "cir", "boulevard", "blvd", "avenue", "ave", "place", "pl", "trail", "trl", "bend", "bnd"]) {
    assert.equal(normalizeStreet(`30 Mountain Brook ${type}`), "30 mountain brook");
  }
  assert.equal(normalizeStreet("311 Devoe Bnd Dr"), "311 devoe");
  assert.equal(normalizeStreet("416 Court St"), "416 court");
  assert.equal(normalizeStreet("30 O'Neal Rd."), "30 oneal");
});

test("trailing marked and unmarked units are removed without dropping route numbers", () => {
  for (const unit of ["Apt 2", "Apartment 2-B", "Unit #2", "Suite 4", "Ste. 8", "#3", "20-B", "19/20"]) {
    assert.equal(normalizeStreet(`4 N Cres Dr ${unit}`), "4 n cres");
  }
  assert.equal(normalizeStreet("601 Chenal  Woods 311"), "601 chenal woods");
  assert.equal(normalizeStreet("1472 Grant County 18"), "1472 grant county 18");
});

test("street cap keeps the first two homes per category, independent of city", () => {
  const input = [
    item("a", "1 Oak Road"),
    item("b", "2 Oak Rd", { city: "Benton" }),
    item("c", "3 Oak", { count: 90 }),
    item("d", "4 Oak", { cat: "commercial" }),
    item("e", "5 Oak Road", { cat: "commercial" }),
    item("f", "6 Oak Rd", { cat: "commercial" }),
  ];
  assert.deepEqual(browseItems(input).map((entry) => entry.id).sort(), ["a", "b", "d", "e"]);
});

test("adjacent street moves to the first later gap where both neighbors differ", () => {
  const input = [
    item("a1", "1 Oak Road"),
    item("a2", "2 Oak Rd"),
    item("b1", "1 Pine Drive"),
    item("b2", "2 Pine Dr"),
    item("c1", "1 Maple Lane"),
  ];
  const result = browseItems(input);
  assert.deepEqual(result.map((entry) => entry.id), ["a1", "b1", "a2", "b2", "c1"]);
  assertNoNeighbors(result);
});

test("reordering skips a gap whose next neighbor is on the same street", () => {
  const input = [
    item("a1", "1 Oak Rd"),
    item("a2", "2 Oak Rd"),
    item("b", "1 Pine Dr"),
    item("a3", "3 Oak Rd", { cat: "commercial" }),
    item("c", "1 Maple Ln"),
    item("d", "1 Elm Ln"),
  ];
  const result = browseItems(input);
  assert.deepEqual(result.map((entry) => entry.id), ["a1", "b", "a3", "c", "a2", "d"]);
  assertNoNeighbors(result);
});

test("when there is no later gap, the extra street tile stays at the end", () => {
  const input = [item("a1", "1 Oak Rd"), item("a2", "2 Oak Rd"), item("a3", "3 Oak Rd", { cat: "commercial" })];
  assert.deepEqual(browseItems(input).map((entry) => entry.id), ["a1", "a3", "a2"]);
});

test("empty streets are never merged or capped and inputs are not changed", () => {
  const input = Object.freeze([
    Object.freeze(item("a", "")),
    Object.freeze(item("b", "")),
    Object.freeze(item("c", "  ")),
    Object.freeze(item("d", "")),
  ]);
  assert.deepEqual(browseItems(input), input);
  assert.deepEqual(browseItems([]), []);
});

test("real gallery has one tile per normalized home, at most two per street and no neighbors", () => {
  const source = JSON.parse(readFileSync(new URL("../data/gallery-curated.json", import.meta.url), "utf8"));
  const before = structuredClone(source);
  const result = browseItems(source);
  const homes = new Set();
  const streets = new Map();
  for (const entry of result) {
    const street = normalizeStreet(entry.street);
    if (!street) continue;
    const city = entry.city.toLowerCase().replace(/[^a-z0-9\s]/g, "").trim().replace(/\s+/g, " ");
    const home = JSON.stringify([street, city]);
    assert.equal(homes.has(home), false, `Duplicate home: ${entry.id}`);
    homes.add(home);
    const key = JSON.stringify([entry.cat, streetName(entry)]);
    const count = (streets.get(key) ?? 0) + 1;
    assert.ok(count <= 2, `Too many tiles: ${key}`);
    streets.set(key, count);
  }
  assertNoNeighbors(result);
  for (const category of new Set(result.map((entry) => entry.cat))) {
    assertNoNeighbors(result.filter((entry) => entry.cat === category));
  }
  assert.deepEqual(source, before);
  assert.ok(result.length < source.length);
});

test("rankItems hides listed homes and puts higher scores first, keeping file order on ties", () => {
  const list = [item("a", "1 Oak St"), item("b", "2 Elm St"), item("c", "3 Ash St"), item("d", "4 Fir St")];
  const out = rankItems(list, { scores: { a: 3, b: 5, d: 5 }, hidden: ["c"] });
  assert.deepEqual(out.map((i) => i.id), ["b", "d", "a"]);
  assert.equal(list.length, 4);
});

test("gallery rank file matches the gallery data and leaves every category populated", () => {
  const items = JSON.parse(readFileSync(new URL("../data/gallery-curated.json", import.meta.url), "utf8"));
  const rank = JSON.parse(readFileSync(new URL("../data/gallery-rank.json", import.meta.url), "utf8"));
  const ids = new Set(items.map((i) => i.id));
  for (const id of [...rank.hidden, ...Object.keys(rank.scores)]) assert.ok(ids.has(id), id);
  for (const id of rank.hidden) assert.equal(rank.scores[id], undefined);
  const shown = rankItems(items, rank);
  assert.equal(shown.length, items.length - rank.hidden.length);
  for (const label of new Set(items.map((i) => i.label))) {
    assert.ok(shown.filter((i) => i.label === label).length >= 2, label);
  }
  assert.ok((rank.scores[shown[0].id] ?? 3) >= (rank.scores[shown[shown.length - 1].id] ?? 3));
});

test("each vertical gallery has one tile per normalized street and city in the real data", () => {
  const source = JSON.parse(readFileSync(new URL("../data/gallery-curated.json", import.meta.url), "utf8"));
  const rank = JSON.parse(readFileSync(new URL("../data/gallery-rank.json", import.meta.url), "utf8"));
  const items = rankItems(source, rank);
  for (const cat of new Set(items.map((item) => item.cat))) {
    const homes = new Set();
    const category = browseItems(items.filter((i) => i.cat === cat));
    assert.ok(category.length > 0, cat);
    for (const entry of category) {
      const street = normalizeStreet(entry.street);
      if (!street) continue;
      const city = entry.city.toLowerCase().replace(/[^a-z0-9\s]/g, "").trim().replace(/\s+/g, " ");
      const home = JSON.stringify([street, city]);
      assert.equal(homes.has(home), false, `Duplicate home in ${cat}: ${entry.id}`);
      homes.add(home);
    }
  }
});
