import { test } from "node:test";
import assert from "node:assert/strict";
import { serviceCallUrl } from "../src/lib/service-calls.ts";

for (const [service, slug] of [
  ["fsbo", "fsbo-call"],
  ["builders", "builders-call"],
  ["multifamily", "multifamily-call"],
  ["commercial", "commercial-scope-call"],
]) {
  test(`${service} opens its service call calendar`, () => {
    assert.equal(
      serviceCallUrl(service),
      `https://link.averyandbryant.com/widget/bookings/${slug}`,
    );
  });
}
