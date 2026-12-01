import { test } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";

// Next supplies this marker during bundling. Node tests run server code directly.
registerHooks({
  resolve(specifier, context, next) {
    if (specifier === "server-only") {
      return { url: "data:text/javascript,export {};", shortCircuit: true };
    }
    return next(specifier, context);
  },
});
const { lookupConfig, lookupStore, fakeFixture } = await import("../src/lib/lookup/server.ts");
const { SupabaseStore } = await import("../src/lib/lookup/supabase-store.ts");
const required = {
  RENTCAST_API_KEY: "rentcast-test",
  SUPABASE_URL: "https://example.supabase.co",
  SUPABASE_PUBLISHABLE_KEY: "publishable-test",
  LOOKUP_DB_TOKEN: "token-test",
};

test("live lookup needs all four settings in every environment", () => {
  const original = process.env;
  try {
    for (const environment of ["production", "preview", "development"]) {
      process.env = { ...required, VERCEL_ENV: environment };
      assert.equal(lookupConfig(lookupStore()).live, true);
      assert.ok(lookupStore() instanceof SupabaseStore);
      for (const missing of Object.keys(required)) {
        process.env = { ...required, VERCEL_ENV: environment };
        delete process.env[missing];
        assert.equal(lookupConfig(lookupStore()).live, false, `${environment}: ${missing}`);
        if (missing !== "RENTCAST_API_KEY" && environment !== "development") {
          assert.equal(lookupStore(), null);
        }
      }
    }
  } finally {
    process.env = original;
  }
});

test("local fixtures stay offline and cannot enable deployed lookups", () => {
  const original = process.env;
  try {
    process.env = { RENTCAST_FAKE: "tier1" };
    assert.equal(fakeFixture(), "tier1");
    assert.equal(lookupConfig(lookupStore()).live, true);
    for (const environment of ["production", "preview"]) {
      process.env = { RENTCAST_FAKE: "tier1", VERCEL_ENV: environment };
      assert.equal(fakeFixture(), null);
      assert.equal(lookupConfig(lookupStore()).live, false);
    }
  } finally {
    process.env = original;
  }
});
