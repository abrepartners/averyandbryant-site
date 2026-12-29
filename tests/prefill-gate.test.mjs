import { test } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { decide, last10, normalizeEmail } from "../src/lib/prefill-gate.ts";

process.env.ARYEO_API_KEY = "prefill-test-key";
process.env.ARYEO_API_BASE_URL = "https://example.com/v1";
globalThis.fetch = async () => {
  throw new Error("Unexpected fetch outside a fake");
};

// Node has no React server context. Stub only the boundary and redirect,
// leaving the actual actions, gate, and session request under test.
registerHooks({
  resolve(specifier, context, next) {
    if (specifier === "server-only") {
      return { url: "data:text/javascript,export {};", shortCircuit: true };
    }
    if (specifier === "next/navigation") {
      const source = `export function redirect(url) {
        const error = new Error("Test redirect");
        error.location = url;
        throw error;
      }`;
      return {
        url: `data:text/javascript,${encodeURIComponent(source)}`,
        shortCircuit: true,
      };
    }
    if (specifier.startsWith("@/")) {
      return next(new URL(`../src/${specifier.slice(2)}.ts`, import.meta.url).href, context);
    }
    return next(specifier, context);
  },
});

const { shouldPrefill } = await import("../src/lib/aryeo.ts");
const { startHomeBooking } = await import("../src/app/book/home/actions.ts");
const { submitOrder } = await import("../src/app/order/[vertical]/actions.ts");
const { ORDER_FORMS, orderFormUrl } = await import("../src/lib/order-forms.ts");

const EMAIL = "client@example.com";
const PHONE = "5015550100";
const WRONG_PHONE = "5015550199";
const CUSTOMER = { email: EMAIL, phone: PHONE, first_name: "Sample", last_name: "Client" };
const EMPTY = { data: [] };
const SESSION_URL = "https://example.com/order-session";

function logs(t) {
  const info = t.mock.method(console, "info", () => {});
  const error = t.mock.method(console, "error", () => {});
  const warn = t.mock.method(console, "warn", () => {});
  return (reason) => {
    assert.deepEqual(info.mock.calls.map((call) => call.arguments), [["[prefill]", reason]]);
    for (const call of error.mock.calls) {
      for (const arg of call.arguments) {
        assert.ok(["string", "number"].includes(typeof arg));
        for (const secret of [EMAIL, PHONE, WRONG_PHONE, "Sample", "Client"]) {
          assert.ok(!String(arg).includes(secret));
        }
      }
    }
    assert.equal(warn.mock.callCount(), 0);
  };
}

function fakeLookup(customers = EMPTY, members = EMPTY) {
  const calls = [];
  const fetcher = async (input, init) => {
    const url = new URL(input);
    calls.push({ url, init });
    assert.equal(init.method, "GET");
    assert.ok(["/v1/customers", "/v1/customer-users"].includes(url.pathname));
    return Response.json(url.pathname === "/v1/customers" ? customers : members);
  };
  return { calls, fetcher };
}

test("helpers normalize email and phone without throwing on missing values", () => {
  assert.equal(normalizeEmail("  CLIENT@EXAMPLE.COM  "), EMAIL);
  for (const value of [undefined, null, 123, {}, []]) {
    assert.equal(normalizeEmail(value), "");
    assert.equal(last10(value), null);
  }
  assert.equal(last10("+1 (501) 555-0100"), PHONE);
  assert.equal(last10("555-0100"), null);
});

const cases = [
  { name: "new email with both lookups empty", reason: "new-email", allow: true },
  { name: "customer email and phone match", customers: { data: [{ email: EMAIL, phone: PHONE }] }, reason: "phone-match", allow: true },
  { name: "owner email and phone match", customers: { data: [{ owner: { email: EMAIL, phone: PHONE } }] }, reason: "phone-match", allow: true },
  { name: "user email and phone match", customers: { data: [{ users: [{ email: EMAIL, phone: PHONE }] }] }, reason: "phone-match", allow: true },
  { name: "customer match accepts the owner phone", customers: { data: [{ email: EMAIL, owner: { email: "owner@example.com", phone: PHONE } }] }, reason: "phone-match", allow: true },
  { name: "owner match accepts the customer phone", customers: { data: [{ phone: PHONE, owner: { email: EMAIL } }] }, reason: "phone-match", allow: true },
  { name: "known email with wrong phone", customers: { data: [{ email: EMAIL, phone: WRONG_PHONE }] }, reason: "phone-mismatch", allow: false },
  { name: "user-only match excludes customer and owner phones", customers: { data: [{ email: "other@example.com", phone: PHONE, owner: { email: "owner@example.com", phone: PHONE }, users: [{ email: EMAIL, phone: WRONG_PHONE }] }] }, reason: "phone-mismatch", allow: false },
  { name: "customer match excludes unrelated users", customers: { data: [{ email: EMAIL, phone: WRONG_PHONE, users: [{ email: "other@example.com", phone: PHONE }] }] }, reason: "phone-mismatch", allow: false },
  { name: "user match excludes other users", customers: { data: [{ users: [{ email: EMAIL, phone: WRONG_PHONE }, { email: "other@example.com", phone: PHONE }] }] }, reason: "phone-mismatch", allow: false },
  { name: "collects all exact records and matching users", customers: { data: [{ email: EMAIL, phone: WRONG_PHONE }, { users: [{ email: EMAIL, phone: WRONG_PHONE }, { email: EMAIL, phone: PHONE }] }] }, reason: "phone-match", allow: true },
  { name: "contains and fuzzy email records are ignored", customers: { data: [{ email: `prefix-${EMAIL}`, phone: WRONG_PHONE, owner: { email: `${EMAIL}.invalid`, phone: WRONG_PHONE }, users: [{ email: `prefix-${EMAIL}`, phone: WRONG_PHONE }] }] }, members: { data: [{ email: `${EMAIL}.invalid`, phone: WRONG_PHONE }] }, reason: "new-email", allow: true },
  { name: "partial match cannot lend its phone to an exact match", customers: { data: [{ email: `prefix-${EMAIL}`, phone: PHONE }, { email: EMAIL, phone: WRONG_PHONE }] }, members: { data: [{ email: `${EMAIL}.invalid`, phone: PHONE }] }, reason: "phone-mismatch", allow: false },
  { name: "uppercase typed email matches lowercase stored email", customer: { ...CUSTOMER, email: "  CLIENT@EXAMPLE.COM " }, customers: { data: [{ email: EMAIL, phone: PHONE }] }, reason: "phone-match", allow: true },
  { name: "stored emails normalize across every path", customers: { data: [{ email: " CLIENT@EXAMPLE.COM ", phone: WRONG_PHONE, owner: { email: " CLIENT@EXAMPLE.COM ", phone: WRONG_PHONE }, users: [{ email: " CLIENT@EXAMPLE.COM ", phone: PHONE }] }] }, reason: "phone-match", allow: true },
  ...["+15015550100", "(501) 555-0100", "501.555.0100"].map((phone) => ({ name: `stored phone format ${phone}`, customers: { data: [{ email: EMAIL, phone }] }, reason: "phone-match", allow: true })),
  { name: "member-only exact match with wrong phone", members: { data: [{ email: EMAIL, phone: WRONG_PHONE }] }, reason: "phone-mismatch", allow: false },
  { name: "member-only normalized match with correct phone", members: { data: [{ email: " CLIENT@EXAMPLE.COM ", phone: "+15015550100" }] }, reason: "phone-match", allow: true },
  { name: "member match can supply the matching phone", customers: { data: [{ email: EMAIL, phone: WRONG_PHONE }] }, members: { data: [{ email: EMAIL, phone: PHONE }] }, reason: "phone-match", allow: true },
  { name: "null and missing nested fields with no match", customers: { data: [null, {}, { email: null, phone: null, owner: null, users: null }, { owner: {}, users: [null, {}] }] }, members: { data: [null, {}, { email: null, phone: null }] }, reason: "new-email", allow: true },
  { name: "exact matches with null or missing phones refuse", customers: { data: [{ email: EMAIL, phone: null, owner: null, users: [null, { email: EMAIL }] }] }, members: { data: [{ email: EMAIL, phone: null }] }, reason: "phone-mismatch", allow: false },
  { name: "stored short phone refuses", customers: { data: [{ email: EMAIL, phone: "555-0100" }] }, reason: "phone-mismatch", allow: false },
  ...[undefined, "", "555-0100", "501555010"].map((phone) => ({ name: `short typed phone ${phone}`, customer: { ...CUSTOMER, phone }, reason: "short-phone", allow: false })),
  ...["customers", "members"].flatMap((endpoint) => [100, 101].map((count) => ({ name: `${endpoint} page with ${count} records refuses even with a matching phone`, [endpoint]: { data: Array.from({ length: count }, () => ({ email: EMAIL, phone: PHONE })) }, reason: "page-full", allow: false }))),
  ...["customers", "members"].flatMap((endpoint) => [99, 100].map((count) => ({ name: `${endpoint} page with ${count} partial matches checks the page limit before new email`, [endpoint]: { data: Array.from({ length: count }, () => ({ email: `prefix-${EMAIL}`, phone: PHONE })) }, reason: count === 100 ? "page-full" : "new-email", allow: count < 100 }))),
];

for (const scenario of cases) {
  test(`gate: ${scenario.name}`, async (t) => {
    const customer = scenario.customer ?? CUSTOMER;
    const customers = scenario.customers ?? EMPTY;
    const members = scenario.members ?? EMPTY;
    assert.deepEqual(decide(customer, customers, members), { allow: scenario.allow, reason: scenario.reason });
    const checkLogs = logs(t);
    const fake = fakeLookup(customers, members);
    assert.equal(await shouldPrefill(customer, fake.fetcher), scenario.allow);
    assert.equal(fake.calls.length, scenario.reason === "short-phone" ? 0 : 2);
    checkLogs(scenario.reason);
  });
}

const failures = [
  ["network error", () => { throw new Error(`${EMAIL} ${PHONE}`); }],
  ["timeout", () => { throw new DOMException("Timed out", "TimeoutError"); }],
  ...[401, 403, 429, 500].map((status) => [`HTTP ${status}`, () => new Response(`${EMAIL} ${PHONE}`, { status })]),
  ["non-JSON body", () => new Response("<html>refused</html>")],
  ["null body", () => Response.json(null)],
  ["missing data", () => Response.json({})],
  ["null data", () => Response.json({ data: null })],
  ["object data", () => Response.json({ data: {} })],
  ["string data", () => Response.json({ data: "invalid" })],
];

for (const endpoint of ["customers", "customer-users"]) {
  for (const [name, fail] of failures) {
    test(`gate refuses ${endpoint} ${name}`, async (t) => {
      const checkLogs = logs(t);
      const fetcher = async (input) => new URL(input).pathname.endsWith(`/${endpoint}`)
        ? fail()
        : Response.json({ data: [{ email: EMAIL, phone: PHONE }] });
      assert.equal(await shouldPrefill(CUSTOMER, fetcher), false);
      checkLogs("lookup-failed");
    });
  }
}

test("pure decision refuses invalid lookup bodies", () => {
  for (const body of [null, undefined, [], {}, { data: null }, { data: {} }, { data: "invalid" }]) {
    assert.deepEqual(decide(CUSTOMER, body, EMPTY), { allow: false, reason: "lookup-failed" });
    assert.deepEqual(decide(CUSTOMER, EMPTY, body), { allow: false, reason: "lookup-failed" });
  }
});

test("gate refuses missing configuration without fetching", async (t) => {
  const checkLogs = logs(t);
  delete process.env.ARYEO_API_KEY;
  try {
    const fake = fakeLookup();
    assert.equal(await shouldPrefill(CUSTOMER, fake.fetcher), false);
    assert.equal(fake.calls.length, 0);
    checkLogs("lookup-failed");
  } finally {
    process.env.ARYEO_API_KEY = "prefill-test-key";
  }
});

test("lookups run in parallel with encoded email, session headers, no cache, and 4 second timeouts", async (t) => {
  const checkLogs = logs(t);
  const email = "  CLIENT+TEST&TEAM@EXAMPLE.COM  ";
  const pending = [];
  const signals = [];
  t.mock.method(AbortSignal, "timeout", (milliseconds) => {
    assert.equal(milliseconds, 4000);
    const signal = new AbortController().signal;
    signals.push(signal);
    return signal;
  });
  const fetcher = (input, init) => new Promise((resolve) => pending.push({ url: new URL(input), init, resolve }));
  const result = shouldPrefill({ ...CUSTOMER, email }, fetcher);
  assert.equal(pending.length, 2);
  assert.equal(signals.length, 2);
  assert.notEqual(signals[0], signals[1]);
  for (const [index, { url, init }] of pending.entries()) {
    const filter = index === 0 ? "filter[email]" : "filter[search]";
    assert.equal(url.origin, "https://example.com");
    assert.equal(url.pathname, index === 0 ? "/v1/customers" : "/v1/customer-users");
    assert.deepEqual([...url.searchParams], [[filter, "client+test&team@example.com"], ["per_page", "100"]]);
    assert.equal(init.method, "GET");
    assert.equal(init.cache, "no-store");
    assert.equal(init.signal, signals[index]);
    assert.deepEqual(init.headers, { Authorization: "Bearer prefill-test-key", "Content-Type": "application/json", Accept: "application/json" });
    assert.equal(init.body, undefined);
  }
  pending.forEach(({ resolve }) => resolve(Response.json(EMPTY)));
  assert.equal(await result, true);
  checkLogs("new-email");
});

function form(customer = CUSTOMER, vertical = "builders") {
  const data = new FormData();
  for (const [key, value] of Object.entries({ ...customer, vertical })) {
    if (value !== undefined) data.set(key, value);
  }
  return data;
}

const actions = [
  { name: "home", action: startHomeBooking, vertical: "real-estate" },
  { name: "order", action: submitOrder, vertical: "builders" },
];

for (const { name, action, vertical } of actions) {
  for (const scenario of [
    cases.find((entry) => entry.reason === "new-email"),
    cases.find((entry) => entry.reason === "phone-match"),
    cases.find((entry) => entry.reason === "phone-mismatch"),
    cases.find((entry) => entry.reason === "page-full"),
    { customer: { ...CUSTOMER, phone: "555-0100" }, reason: "short-phone", allow: false },
    { customers: { data: null }, reason: "lookup-failed", allow: false },
  ]) {
    test(`${name} action: ${scenario.reason} uses the correct redirect and session count`, async (t) => {
      const checkLogs = logs(t);
      const customer = { ...(scenario.customer ?? CUSTOMER), email: "CLIENT@EXAMPLE.COM" };
      const fake = fakeLookup(scenario.customers ?? EMPTY, scenario.members ?? EMPTY);
      const sessions = [];
      t.mock.method(globalThis, "fetch", async (input, init) => {
        if (new URL(input).pathname === "/v1/order-form-sessions") {
          assert.equal(fake.calls.length, 2);
          assert.equal(init.method, "POST");
          sessions.push(JSON.parse(init.body));
          return Response.json({ data: { url: SESSION_URL } });
        }
        return fake.fetcher(input, init);
      });
      await assert.rejects(action({}, form(customer, vertical)), (error) => {
        assert.equal(error.location, scenario.allow ? SESSION_URL : orderFormUrl(vertical));
        return true;
      });
      assert.deepEqual(sessions, scenario.allow ? [{ order_form_id: ORDER_FORMS[vertical], customer_data: customer }] : []);
      assert.equal(fake.calls.length, scenario.reason === "short-phone" ? 0 : 2);
      checkLogs(scenario.reason);
    });
  }

  for (const failure of ["HTTP error", "missing URL", "network error"]) {
    test(`${name} action keeps its session ${failure} fallback without logging personal data`, async (t) => {
      const checkLogs = logs(t);
      const fake = fakeLookup();
      let sessions = 0;
      t.mock.method(globalThis, "fetch", async (input, init) => {
        if (new URL(input).pathname !== "/v1/order-form-sessions") return fake.fetcher(input, init);
        sessions++;
        if (failure === "network error") throw new Error(`${EMAIL} ${PHONE}`);
        return Response.json({ data: { email: EMAIL, phone: PHONE } }, { status: failure === "HTTP error" ? 422 : 200 });
      });
      const result = action({}, form(CUSTOMER, vertical));
      if (failure === "network error") {
        assert.deepEqual(await result, { error: "We couldn't start your order. Please try again or call (501) 502-2925." });
      } else {
        await assert.rejects(result, (error) => error.location === orderFormUrl(vertical));
      }
      assert.equal(sessions, 1);
      checkLogs("new-email");
    });
  }

  test(`${name} action keeps required field messages and skips fetching`, async (t) => {
    const fetcher = t.mock.method(globalThis, "fetch", async () => { throw new Error("Unexpected fetch"); });
    assert.deepEqual(await action({}, form({ ...CUSTOMER, email: "" }, vertical)), { error: "Email is required." });
    assert.deepEqual(await action({}, form({ ...CUSTOMER, phone: "" }, vertical)), { error: "Phone is required." });
    assert.equal(fetcher.mock.callCount(), 0);
  });
}

test("order action uses each vertical's plain link when prefill is refused", async (t) => {
  t.mock.method(console, "info", () => {});
  const fetcher = t.mock.method(globalThis, "fetch", async () => { throw new Error("Unexpected fetch"); });
  for (const vertical of Object.keys(ORDER_FORMS)) {
    await assert.rejects(submitOrder({}, form({ ...CUSTOMER, phone: "555-0100" }, vertical)), (error) => error.location === orderFormUrl(vertical));
  }
  assert.deepEqual(await submitOrder({}, form(CUSTOMER, "invalid")), { error: "Invalid service selection." });
  assert.equal(fetcher.mock.callCount(), 0);
});
