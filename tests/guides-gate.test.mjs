// Draft guides must not exist on the production site (owner ruling, Dec 1).
import { test } from "node:test";
import assert from "node:assert/strict";
import { GUIDES, PUBLISHED_GUIDES, routable, guideBySlug } from "../src/lib/guides/index.ts";

const drafts = GUIDES.filter((g) => g.status === "draft").map((g) => g.slug);

test("there are drafts to gate", () => {
  assert.ok(drafts.length >= 2);
});

test("production: drafts are not routable and resolve to nothing", () => {
  const slugs = routable("production").map((g) => g.slug);
  for (const d of drafts) {
    assert.ok(!slugs.includes(d), d);
    assert.equal(guideBySlug(d, "production"), undefined);
  }
  assert.deepEqual(slugs, PUBLISHED_GUIDES.map((g) => g.slug));
});

test("preview and local: drafts still render for review", () => {
  for (const env of ["preview", "development", undefined]) {
    for (const d of drafts) assert.ok(guideBySlug(d, env), `${d} @ ${env}`);
  }
});

test("published lists (sitemap, /guides, llms.txt) never include drafts", () => {
  assert.ok(PUBLISHED_GUIDES.every((g) => g.status === "published"));
});

test("no published guide leans on List With Freedom", () => {
  const text = JSON.stringify(PUBLISHED_GUIDES);
  assert.ok(!/Freedom|lwf/.test(text));
});
