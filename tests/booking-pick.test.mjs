import { test } from "node:test";
import assert from "node:assert/strict";
import { initialPick, togglePick } from "../src/lib/booking-pick.ts";

const packages = [
  { name: "Listing Launch Kit", recommended: false },
  { name: "Listing Domination System", recommended: true },
];

test("initial pick is empty without a query value, even with a recommended package", () => {
  assert.equal(initialPick(packages), "");
  assert.equal(initialPick(packages, ""), "");
  assert.equal(initialPick([]), "");
});

test("initial pick honors an exact package name from the query", () => {
  for (const { name } of packages) assert.equal(initialPick(packages, name), name);
});

test("initial pick rejects unknown names and single-service query values", () => {
  assert.equal(initialPick(packages, "Unknown package"), "");
  assert.equal(initialPick(packages, "listing launch kit"), "");
  assert.equal(initialPick(packages, "one:photos:0"), "");
});

test("toggle picks, replaces and clears packages and single services", () => {
  let pick = togglePick("", packages[0].name);
  assert.equal(pick, packages[0].name);
  pick = togglePick(pick, packages[1].name);
  assert.equal(pick, packages[1].name);
  pick = togglePick(pick, packages[1].name);
  assert.equal(pick, "");
  pick = togglePick(pick, "one:photos:0");
  assert.equal(pick, "one:photos:0");
  pick = togglePick(pick, "one:photos:1");
  assert.equal(pick, "one:photos:1");
  pick = togglePick(pick, "one:photos:1");
  assert.equal(pick, "");
  assert.equal(togglePick(packages[0].name, "one:photos:0"), "one:photos:0");
  assert.equal(togglePick("one:photos:0", packages[0].name), packages[0].name);
});
