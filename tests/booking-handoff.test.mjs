import { test } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
process.env.ARYEO_API_KEY = "booking-test-key";
process.env.ARYEO_API_BASE_URL = "https://example.com/v1";
process.env.VERCEL_ENV = "preview";
globalThis.fetch = async () => { throw new Error("Unexpected fetch outside a fake"); };
registerHooks({ resolve(specifier, context, next) {
  if (specifier === "server-only") return { url: "data:text/javascript,export {};", shortCircuit: true };
  if (specifier === "next/navigation") return { url: `data:text/javascript,${encodeURIComponent('export function redirect(url) { const error = new Error("Test redirect"); error.location = url; throw error; }')}`, shortCircuit: true };
  if (specifier.startsWith("@/")) return next(new URL(`../src/${specifier.slice(2)}.ts`, import.meta.url).href, context);
  return next(specifier, context);
} });
const { bookingHandoff, BookingHandoffError, mergeNotes, NOTE_LIMIT } = await import("../src/lib/booking-handoff.ts");
const { checkAddress, confirmTypedAddress, startHomeBooking } = await import("../src/app/book/home/actions.ts");
const { PRODUCT_IDS, bookingPrices } = await import("../src/lib/live-prices.ts");
const { blankBooking, PACKAGE_NAMES } = await import("../src/lib/booking-rules.ts");
const { ORDER_FORMS, orderFormUrl } = await import("../src/lib/order-forms.ts");
const ORDER_ID = "12345678-1234-4234-8234-123456789abc";
const SESSION_URL = "https://example.com/session";
const FINAL_URL = `https://example.com/form?order_id=${ORDER_ID}`;
const CUSTOMER = { first_name: "Sample", last_name: "Client Person", email: "sample@example.com", phone: "5015550100" };
const ADDRESS = { street_number: "500", street_name: "Woodlane St", city: "Little Rock", state_or_province: "AR", postal_code: "72201", country: "US", latitude: 34.7465, longitude: -92.2896 };
const ITEMS = [{ product_variant_id: "launch-small", quantity: 1 }, { product_variant_id: "staging", quantity: 3 }];
const LOCKBOX_CODE = "4821";
const GATE_CODE = "7788";
const TYPED = { street: "7 Brand New Build Trail", city: "Little Rock", zip: "72223" };
const TYPED_WARNING = "Address check: not on the map. Typed by the client. Map point is the ZIP center, confirm travel.";
const personal = ["Sample", "Client Person", "sample@example.com", "5015550100", "Woodlane", "Little Rock", LOCKBOX_CODE, GATE_CODE, TYPED.street, "Lot 14 Ridge Road"];
function logs(t) {
  const spies = ["info", "warn", "error", "log", "debug", "dir", "table", "trace"].map((method) => t.mock.method(console, method, () => {}));
  return () => {
    for (const spy of spies) for (const { arguments: args } of spy.mock.calls) for (const arg of args) {
      assert.ok(["number", "string"].includes(typeof arg));
      for (const secret of personal) assert.ok(!String(arg).includes(secret), "Personal data leaked to a log");
    }
  };
}
function opened(url = FINAL_URL, status = 200) {
  const response = new Response("calendar", { status });
  Object.defineProperty(response, "url", { value: url });
  return response;
}
function fakeHandoff(override = {}) {
  const calls = [];
  const fetcher = async (input, init) => {
    const url = new URL(input);
    calls.push({ url, init });
    const stage = url.pathname.endsWith("order-form-sessions") ? "session" : url.pathname.endsWith("order-items") ? "items"
      : url.pathname.endsWith("/notes") ? "noteWrite" : url.pathname.includes("/orders/") ? "noteRead" : "open";
    if (override[stage]) return override[stage](input, init);
    if (stage === "session") return Response.json({ data: { url: SESSION_URL } });
    if (stage === "open") return opened();
    if (stage === "noteRead") return Response.json({ data: { internal_notes: null } });
    if (stage === "noteWrite") return Response.json({ status: "success" });
    return Response.json({ data: {} }, { status: 201 });
  };
  return { calls, fetcher };
}

test("handoff posts session, opens it, then adds trusted variant quantities", async (t) => {
  const checkLogs = logs(t);
  const signals = [];
  t.mock.method(AbortSignal, "timeout", (ms) => {
    assert.equal(ms, 10000);
    const signal = new AbortController().signal;
    signals.push(signal);
    return signal;
  });
  const fake = fakeHandoff();
  assert.equal(await bookingHandoff({ address: ADDRESS, customer: CUSTOMER, items: ITEMS }, fake.fetcher), FINAL_URL);
  assert.deepEqual(fake.calls.map((call) => [call.url.pathname, call.init.method]), [["/v1/order-form-sessions", "POST"], ["/session", "GET"], ["/v1/order-items", "POST"], ["/v1/order-items", "POST"]]);
  assert.deepEqual(JSON.parse(fake.calls[0].init.body), { order_form_id: ORDER_FORMS["real-estate"], address_data: ADDRESS, customer_data: CUSTOMER });
  assert.equal(fake.calls[1].init.redirect, "follow");
  assert.equal(fake.calls[1].init.headers.Accept, "text/html");
  assert.match(fake.calls[1].init.headers["User-Agent"], /Mozilla/);
  assert.equal(fake.calls[1].init.headers.Authorization, undefined);
  for (const [i, item] of ITEMS.entries()) assert.deepEqual(JSON.parse(fake.calls[i + 2].init.body), { order_id: ORDER_ID, ...item });
  for (const [i, call] of fake.calls.entries()) {
    assert.equal(call.init.cache, "no-store");
    assert.equal(call.init.signal, signals[i]);
    for (const secret of personal) assert.ok(!call.url.href.includes(secret));
  }
  checkLogs();
});

test("address and picks still transfer without a customer_data key", async () => {
  const fake = fakeHandoff();
  await bookingHandoff({ address: ADDRESS, items: ITEMS }, fake.fetcher);
  const body = JSON.parse(fake.calls[0].init.body);
  assert.equal(Object.hasOwn(body, "customer_data"), false);
  assert.deepEqual(body.address_data, ADDRESS);
});

test("an empty street number is omitted, with all other address fields kept", async () => {
  const fake = fakeHandoff();
  const address = { ...ADDRESS, street_number: "", street_name: "Lot 14 Ridge Road" };
  await bookingHandoff({ address, items: ITEMS }, fake.fetcher);
  const sent = JSON.parse(fake.calls[0].init.body).address_data;
  assert.equal(Object.hasOwn(sent, "street_number"), false);
  const { street_number, ...expected } = address;
  assert.equal(street_number, "");
  assert.deepEqual(sent, expected);
  assert.equal(address.street_number, "");
});

for (const [stage, name, failure, expectedCalls] of [
  ["session", "HTTP error", () => Response.json({ email: CUSTOMER.email }, { status: 422 }), 1],
  ["session", "missing URL", () => Response.json({ data: {} }), 1],
  ["session", "bad JSON", () => new Response("bad"), 1],
  ["session", "network", () => { throw new Error(CUSTOMER.email); }, 1],
  ["open", "HTTP error", () => opened(FINAL_URL, 503), 2],
  ["open", "missing final order ID", () => opened(SESSION_URL), 2],
  ["open", "invalid order ID", () => opened(`https://example.com/form?order_id=${CUSTOMER.email}`), 2],
  ["open", "network", () => { throw new Error(CUSTOMER.phone); }, 2],
  ["items", "requires 201", () => Response.json({ data: {} }), 3],
  ["items", "HTTP error", () => Response.json({ address: ADDRESS }, { status: 422 }), 3],
  ["items", "network", () => { throw new Error(ADDRESS.street_name); }, 3],
]) test(`handoff ${stage}: ${name} has a safe stage error`, async (t) => {
  const checkLogs = logs(t);
  const fake = fakeHandoff({ [stage]: failure });
  await assert.rejects(bookingHandoff({ address: ADDRESS, customer: CUSTOMER, items: ITEMS }, fake.fetcher), (error) => {
    assert.ok(error instanceof BookingHandoffError);
    assert.equal(error.stage, stage);
    for (const secret of personal) assert.ok(!error.message.includes(secret));
    return true;
  });
  assert.equal(fake.calls.length, expectedCalls);
  checkLogs();
});

test("handoff never takes order ID from the original session URL", async (t) => {
  logs(t);
  const fake = fakeHandoff({ session: () => Response.json({ data: { url: `${SESSION_URL}?order_id=${ORDER_ID}` } }), open: () => opened(SESSION_URL) });
  await assert.rejects(bookingHandoff({ address: ADDRESS, items: ITEMS }, fake.fetcher), (error) => error.stage === "open");
});

test("missing coordinates fail before any request", async (t) => {
  const checkLogs = logs(t);
  const fake = fakeHandoff();
  await assert.rejects(bookingHandoff({ address: { ...ADDRESS, latitude: undefined }, items: ITEMS }, fake.fetcher), (error) => error.stage === "session");
  assert.equal(fake.calls.length, 0);
  checkLogs();
});

const census = { result: { addressMatches: [{ matchedAddress: "500 WOODLANE ST, LITTLE ROCK, AR, 72201", coordinates: { x: ADDRESS.longitude, y: ADDRESS.latitude }, addressComponents: { city: "LITTLE ROCK", state: "AR", zip: "72201" } }] } };
const products = { data: [
  { id: PRODUCT_IDS.launch, variants: [{ id: "launch-small", title: "Up to 3,500 sq ft", price: 30000 }, { id: "launch-large", title: "3,501 to 10,000 sq ft", price: 50000 }] },
  { id: PRODUCT_IDS.photos, variants: [{ id: "photo-25", title: "25 photos", price: 20000 }] },
  { id: PRODUCT_IDS.addStaging, variants: [{ id: "staging", title: null, price: 5000 }] },
] };
function booking(patch = {}) {
  return { ...blankBooking(PACKAGE_NAMES[0]), addressText: "500 Woodlane St, Little Rock, AR 72201", access: "Lockbox", occupancy: "Empty", rooms: 3,
    accessDetail: LOCKBOX_CODE, gateCode: GATE_CODE, flexible: "Yes", heard: "Google",
    fullName: "Sample Client Person", email: CUSTOMER.email, phone: CUSTOMER.phone, ...patch };
}
function form(answers = booking()) {
  const data = new FormData();
  data.set("booking", JSON.stringify(answers));
  return data;
}
function fakeAction(t, { allowed = true, geo = census, failStage, failLead = false } = {}) {
  const calls = [];
  t.mock.method(globalThis, "fetch", async (input, init) => {
    const url = new URL(input);
    calls.push({ url, init });
    if (url.pathname === "/v1/products") {
      assert.equal(init.cache, "no-store");
      return Response.json(products);
    }
    if (url.hostname === "geocoding.geo.census.gov") {
      if (geo === "down") throw new Error(ADDRESS.street_name);
      return Response.json(geo);
    }
    if (["/v1/customers", "/v1/customer-users"].includes(url.pathname)) return Response.json({ data: allowed ? [] : [{ email: CUSTOMER.email, phone: "5015550199" }] });
    if (url.hostname === "services.leadconnectorhq.com") {
      if (failLead) throw new Error(`${CUSTOMER.email} ${TYPED.street}`);
      return Response.json({ contact: { id: "contact-test" } });
    }
    if (url.pathname === "/v1/order-form-sessions") {
      if (failStage === "session") throw new Error(`${CUSTOMER.email} ${TYPED.street}`);
      return Response.json({ data: { url: SESSION_URL } });
    }
    if (url.pathname === "/session") return failStage === "open" ? opened(SESSION_URL) : opened();
    if (url.pathname === "/v1/order-items") return Response.json({}, { status: failStage === "items" ? 422 : 201 });
    if (url.pathname === `/v1/orders/${ORDER_ID}`) {
      if (failStage === "noteRead") throw new Error(`${LOCKBOX_CODE} ${GATE_CODE} ${TYPED.street}`);
      return Response.json({ data: { internal_notes: "Office note." } });
    }
    if (url.pathname === `/v1/orders/${ORDER_ID}/notes`) {
      if (failStage === "noteWrite") throw new Error(`${LOCKBOX_CODE} ${GATE_CODE} ${TYPED.street}`);
      return Response.json({ status: "success" });
    }
    throw new Error("Unexpected fake endpoint");
  });
  return calls;
}

function checkCodeRequests(calls) {
  for (const { url, init } of calls) {
    for (const code of [LOCKBOX_CODE, GATE_CODE]) {
      assert.ok(!url.href.includes(code), "Code leaked to a URL");
      assert.ok(!JSON.stringify(init.headers ?? {}).includes(code), "Code leaked to a header");
      if (url.pathname !== `/v1/orders/${ORDER_ID}/notes`) assert.ok(!String(init.body ?? "").includes(code), "Code leaked outside the Aryeo notes body");
    }
  }
}

for (const allowed of [true, false]) test(`new action keeps picks when contact gate is ${allowed}`, async (t) => {
  const checkLogs = logs(t);
  const calls = fakeAction(t, { allowed });
  await assert.rejects(startHomeBooking({}, form()), (error) => error.location === FINAL_URL);
  const session = JSON.parse(calls.find((call) => call.url.pathname.endsWith("order-form-sessions")).init.body);
  assert.equal(Object.hasOwn(session, "customer_data"), allowed);
  if (allowed) assert.deepEqual(session.customer_data, CUSTOMER);
  assert.deepEqual(session.address_data, ADDRESS);
  assert.deepEqual(calls.filter((call) => call.url.pathname.endsWith("order-items")).map((call) => JSON.parse(call.init.body)), ITEMS.map((item) => ({ order_id: ORDER_ID, ...item })));
  assert.ok(!calls.some((call) => call.url.hostname === "services.leadconnectorhq.com"));
  checkCodeRequests(calls);
  checkLogs();
});

for (const allowed of [true, false]) test(`production lead save respects gate ${allowed} and separate tags`, async (t) => {
  const checkLogs = logs(t);
  process.env.VERCEL_ENV = "production";
  process.env.GHL_API_TOKEN = "booking-test-token";
  process.env.GHL_LOCATION_ID = "booking-test-location";
  try {
    const calls = fakeAction(t, { allowed });
    await assert.rejects(startHomeBooking({}, form(booking({ note: "Pets are outside", heard: "Realtor", referral: "Agent Sample" }))), (error) => error.location === FINAL_URL);
    const orderNote = calls.find((call) => call.url.pathname === `/v1/orders/${ORDER_ID}/notes`);
    assert.equal(orderNote.init.method, "PUT");
    assert.equal(JSON.parse(orderNote.init.body).internal_notes, [
      "Office note.", "", "Booking form answers:", "Vacant or occupied: Vacant",
      `How we get in: Lockbox, code ${LOCKBOX_CODE}`, `Gated community code: ${GATE_CODE}`, "Square footage: 2,000",
      "What to capture or anything we should know: Pets are outside", "How did you hear about us: Realtor (Agent Sample)", "Scheduling flexible: Yes",
    ].join("\n"));
    const lead = calls.filter((call) => call.url.hostname === "services.leadconnectorhq.com");
    assert.equal(lead.length, allowed ? 3 : 0);
    if (allowed) {
      assert.deepEqual(lead.map((call) => call.url.pathname), ["/contacts/upsert", "/contacts/contact-test/tags", "/contacts/contact-test/notes"]);
      assert.equal(Object.hasOwn(JSON.parse(lead[0].init.body), "tags"), false);
      assert.equal(JSON.parse(lead[0].init.body).source, "site-booking-form");
      assert.deepEqual(JSON.parse(lead[1].init.body).tags, ["booking-started"]);
      const note = JSON.parse(lead[2].init.body).body;
      assert.equal(note, [
        "Booking form answers:", "Vacant or occupied: Vacant", "How we get in: Lockbox, code on the Aryeo order",
        "Gated community code: On the Aryeo order", "Square footage: 2,000", "What to capture or anything we should know: Pets are outside",
        "How did you hear about us: Realtor (Agent Sample)", "Scheduling flexible: Yes",
        `Picks: ${PACKAGE_NAMES[0]}, 3 staged rooms`, "Address: 500 Woodlane St, Little Rock, AR 72201",
      ].join("\n"));
      for (const code of [LOCKBOX_CODE, GATE_CODE]) assert.ok(!lead[2].init.body.includes(code));
    }
    checkCodeRequests(calls);
    checkLogs();
  } finally { process.env.VERCEL_ENV = "preview"; }
});

test("failed lead save does not block the handoff or log personal data", async (t) => {
  const checkLogs = logs(t);
  process.env.VERCEL_ENV = "production";
  try {
    fakeAction(t, { failLead: true });
    await assert.rejects(startHomeBooking({}, form()), (error) => error.location === FINAL_URL);
    checkLogs();
  } finally { process.env.VERCEL_ENV = "preview"; }
});

test("lead save stops waiting at five seconds and skips later writes", async (t) => {
  const checkLogs = logs(t);
  process.env.VERCEL_ENV = "production";
  try {
    const calls = fakeAction(t);
    const fakeFetch = globalThis.fetch;
    let releaseLead;
    t.mock.method(globalThis, "fetch", (input, init) => {
      if (new URL(input).pathname === "/contacts/upsert") {
        return new Promise((resolve) => { releaseLead = resolve; });
      }
      return fakeFetch(input, init);
    });
    let timers = 0;
    t.mock.method(globalThis, "setTimeout", (callback, milliseconds) => {
      assert.equal(milliseconds, 5000);
      timers++;
      queueMicrotask(callback);
      return 0;
    });
    await assert.rejects(startHomeBooking({}, form()), (error) => error.location === FINAL_URL);
    assert.equal(timers, 1);
    releaseLead(Response.json({ contact: { id: "late-contact" } }));
    await new Promise((resolve) => setImmediate(resolve));
    assert.ok(!calls.some((call) => call.url.pathname.includes("late-contact")));
    checkLogs();
  } finally { process.env.VERCEL_ENV = "preview"; }
});

for (const geo of ["down", { result: { addressMatches: [] } }]) test(`action offers full form when geocoding is ${typeof geo === "string" ? geo : "unmatched"}`, async (t) => {
  const checkLogs = logs(t);
  const calls = fakeAction(t, { geo });
  assert.deepEqual(await startHomeBooking({}, form()), { fallbackUrl: orderFormUrl("real-estate"), error: "We couldn't place that address on the map, so your picks can't carry over. You can still book on the full form." });
  assert.ok(!calls.some((call) => call.url.pathname.endsWith("order-form-sessions")));
  checkLogs();
});
for (const failStage of ["session", "open", "items"]) test(`action returns a safe full-form fallback at ${failStage}`, async (t) => {
  const checkLogs = logs(t);
  const calls = fakeAction(t, { failStage });
  const result = await startHomeBooking({}, form());
  assert.deepEqual(result, { fallbackUrl: orderFormUrl("real-estate"), error: "We couldn't carry your picks over. You can still book on the full form and choose them there." });
  for (const code of [LOCKBOX_CODE, GATE_CODE]) assert.ok(!JSON.stringify(result).includes(code));
  checkCodeRequests(calls);
  checkLogs();
});

for (const failStage of ["noteRead", "noteWrite"]) test(`action hides codes when ${failStage} throws them`, async (t) => {
  const checkLogs = logs(t);
  const calls = fakeAction(t, { failStage });
  await assert.rejects(startHomeBooking({}, form()), (error) => error.location === FINAL_URL);
  checkCodeRequests(calls);
  checkLogs();
});

test("action validates answers before requests and rejects forged picks", async (t) => {
  const calls = fakeAction(t);
  for (const [patch, error] of [
    [{ packageName: "" }, "Choose a package or a single service."], [{ sqft: 499 }, "Enter a home size from 500 to 10,000 sq ft."],
    [{ fullName: "" }, "Add your name."], [{ email: "bad" }, "Add an email we can confirm to."], [{ phone: "555-0100" }, "Add a 10-digit phone number."],
    [{ addressText: "" }, "Add the address so we can find the home."], [{ access: "" }, "Pick one. You can change it later."], [{ occupancy: "" }, "Pick one so we know what to expect."],
    [{ flexible: "" }, "Pick one."], [{ heard: "" }, "Pick one."], [{ heard: "Unknown source" }, "Check your answers and try again."],
  ]) assert.deepEqual(await startHomeBooking({}, form(booking(patch))), { error });
  for (const field of ["accessDetail", "gateCode", "music", "heard", "referral"]) {
    const older = booking();
    delete older[field];
    assert.deepEqual(await startHomeBooking({}, form(older)), { error: "Check your answers and try again." });
  }
  assert.equal(calls.length, 0);
  assert.ok((await startHomeBooking({}, form(booking({ packageName: "forged" })))).error);
  assert.deepEqual(calls.map((call) => call.url.pathname), ["/v1/products"]);
});

test("action resolves the current size and ignores client price, ID and matched address", async (t) => {
  logs(t);
  const calls = fakeAction(t);
  await assert.rejects(startHomeBooking({}, form(booking({ sqft: 6000, rooms: 0, variantId: "forged", price: 1, matched: { address: { latitude: 0, longitude: 0 } } }))), (error) => error.location === FINAL_URL);
  assert.deepEqual(JSON.parse(calls.find((call) => call.url.pathname.endsWith("order-items")).init.body), { order_id: ORDER_ID, product_variant_id: "launch-large", quantity: 1 });
  assert.deepEqual(JSON.parse(calls.find((call) => call.url.pathname.endsWith("order-form-sessions")).init.body).address_data, ADDRESS);
});

test("checkAddress trims, caps input and returns travel with matched parts", async (t) => {
  const calls = fakeAction(t);
  const result = await checkAddress(`  ${"a".repeat(250)}  `);
  assert.equal(calls[0].url.searchParams.get("address"), "a".repeat(200));
  assert.equal(result.status, "match");
  assert.equal(result.display, "500 Woodlane St, Little Rock, AR 72201");
  assert.deepEqual(result.address, ADDRESS);
  assert.equal(result.feeCents, 0);
  assert.ok(result.miles > 0);
});

test("catalog preserves variants, normalized labels and optional add-ons", () => {
  const prices = bookingPrices({ photos: [{ id: "photo", title: "25 photos", price: 20000 }], video: [{ id: "long", title: "90\u2013120 seconds", price: 30000 }], addStaging: [{ id: "room", title: "", price: 5000 }] });
  assert.equal(prices.singles[0].options[0].variantId, "photo");
  assert.equal(prices.singles[1].options[0].label, "90 to 120 seconds");
  assert.deepEqual(Object.keys(prices.addons), ["staging"]);
  assert.equal(prices.addons.staging.variantId, "room");
});

test("order note is read first, then written with the old text kept", async (t) => {
  const checkLogs = logs(t);
  const { calls, fetcher } = fakeHandoff({ noteRead: async () => Response.json({ data: { internal_notes: "Office note.  \n" } }) });
  const url = await bookingHandoff({ address: ADDRESS, items: ITEMS, note: "Home size: 2,000 sq ft\nAccess: Lockbox" }, fetcher);
  assert.equal(url, FINAL_URL);
  const tail = calls.slice(-2);
  assert.equal(tail[0].init.method, "GET");
  assert.equal(tail[0].url.pathname, `/v1/orders/${ORDER_ID}`);
  assert.equal(tail[1].init.method, "PUT");
  assert.equal(tail[1].url.pathname, `/v1/orders/${ORDER_ID}/notes`);
  assert.deepEqual(JSON.parse(tail[1].init.body), { internal_notes: "Office note.\n\nHome size: 2,000 sq ft\nAccess: Lockbox" });
  checkLogs();
});

test("no note means no order read or notes write", async () => {
  const { calls, fetcher } = fakeHandoff();
  await bookingHandoff({ address: ADDRESS, items: ITEMS }, fetcher);
  assert.ok(!calls.some((call) => call.url.pathname.includes("/orders/")));
});

test("a refused note read or write never blocks the booking and logs no text", async (t) => {
  for (const override of [
    { noteRead: async () => new Response("no", { status: 401 }) },
    { noteWrite: async () => new Response("no", { status: 401 }) },
    { noteRead: async () => { throw new Error("Woodlane"); } },
  ]) {
    const checkLogs = logs(t);
    const { calls, fetcher } = fakeHandoff(override);
    assert.equal(await bookingHandoff({ address: ADDRESS, items: ITEMS, note: "Client note: Sample gate on Woodlane" }, fetcher), FINAL_URL);
    if (override.noteRead) assert.ok(!calls.some((call) => call.init.method === "PUT"));
    checkLogs();
    t.mock.restoreAll();
  }
});

test("mergeNotes keeps existing text whole and stays inside the limit", () => {
  assert.equal(mergeNotes(null, " A\nB "), "A\nB");
  assert.equal(mergeNotes("Old", "New"), "Old\n\nNew");
  const long = mergeNotes("x".repeat(2000), "y".repeat(900));
  assert.equal(long.length, NOTE_LIMIT);
  assert.ok(long.startsWith("x".repeat(2000) + "\n\ny"));
  assert.equal(mergeNotes("x".repeat(2490), "Home size: 2,000 sq ft"), null);
  assert.equal(mergeNotes("Old", "   "), null);
});

for (const [name, geo] of [["none", { result: { addressMatches: [] } }], ["down", "down"]]) {
  test(`checkAddress returns a typed guess when the map result is ${name}`, async (t) => {
    const checkLogs = logs(t);
    fakeAction(t, { geo });
    assert.deepEqual(await checkAddress(" 7 Brand New Build Trail, Little Rock, AR 72223 "), { status: name, guess: TYPED });
    checkLogs();
  });
  test(`a confirmed address reaches handoff with the ZIP center when the map result is ${name}`, async (t) => {
    const checkLogs = logs(t);
    const calls = fakeAction(t, { geo });
    // Recheck the original text only. Typed values belong in request bodies, not URLs.
    await assert.rejects(startHomeBooking({}, form(booking({ confirmed: TYPED }))), (error) => error.location === FINAL_URL);
    const session = JSON.parse(calls.find((call) => call.url.pathname.endsWith("order-form-sessions")).init.body);
    assert.deepEqual(session.address_data, { street_number: "7", street_name: "Brand New Build Trail", city: "Little Rock", state_or_province: "AR",
      postal_code: "72223", country: "US", latitude: 34.791, longitude: -92.495 });
    assert.deepEqual(session.customer_data, CUSTOMER);
    assert.deepEqual(calls.filter((call) => call.url.pathname.endsWith("order-items")).map((call) => JSON.parse(call.init.body)), ITEMS.map((item) => ({ order_id: ORDER_ID, ...item })));
    const note = JSON.parse(calls.find((call) => call.url.pathname === `/v1/orders/${ORDER_ID}/notes`).init.body).internal_notes;
    assert.equal(note.split("\n").at(-1), TYPED_WARNING);
    assert.ok(note.includes(`Lockbox, code ${LOCKBOX_CODE}`));
    assert.ok(!calls.some((call) => call.url.hostname === "services.leadconnectorhq.com"));
    for (const call of calls) assert.ok(!decodeURIComponent(call.url.href).includes(TYPED.street));
    checkCodeRequests(calls);
    checkLogs();
  });
}

test("empty address guesses and typed confirmation need no requests", async (t) => {
  const calls = fakeAction(t);
  assert.deepEqual(await checkAddress("  "), { status: "none", guess: { street: "", city: "", zip: "" } });
  assert.deepEqual(await confirmTypedAddress({ ...TYPED, street: " 7  Brand New Build Trail " }), { ok: true, typed: TYPED });
  assert.deepEqual(await confirmTypedAddress({ ...TYPED, zip: "99999" }), { ok: false, reason: "zip" });
  for (const value of [null, {}, { ...TYPED, zip: "7222" }, { ...TYPED, street: "Bad\nStreet" }]) {
    assert.deepEqual(await confirmTypedAddress(value), { ok: false, reason: "invalid" });
  }
  assert.equal(calls.length, 0);
});

for (const confirmed of [{ ...TYPED, zip: "99999" }, { ...TYPED, city: "" }]) {
  test(`invalid typed fallback stays on the full form: ${confirmed.zip}/${confirmed.city || "no city"}`, async (t) => {
    const checkLogs = logs(t);
    const calls = fakeAction(t, { geo: "down" });
    assert.deepEqual(await startHomeBooking({}, form(booking({ confirmed }))), {
      fallbackUrl: orderFormUrl("real-estate"), error: "We couldn't place that address on the map, so your picks can't carry over. You can still book on the full form.",
    });
    assert.ok(!calls.some((call) => call.url.pathname.endsWith("order-form-sessions")));
    checkLogs();
  });
}

for (const allowed of [true, false]) test(`typed production notes preserve privacy gate ${allowed} and end with the travel warning`, async (t) => {
  const checkLogs = logs(t);
  process.env.VERCEL_ENV = "production";
  process.env.GHL_API_TOKEN = "booking-test-token";
  process.env.GHL_LOCATION_ID = "booking-test-location";
  try {
    const calls = fakeAction(t, { allowed, geo: "down" });
    const confirmed = { street: "Lot 14 Ridge Road", city: "Benton", zip: "72019" };
    await assert.rejects(startHomeBooking({}, form(booking({ confirmed }))), (error) => error.location === FINAL_URL);
    const session = JSON.parse(calls.find((call) => call.url.pathname.endsWith("order-form-sessions")).init.body);
    assert.equal(Object.hasOwn(session, "customer_data"), allowed);
    assert.deepEqual(session.address_data, { street_name: "Lot 14 Ridge Road", city: "Benton", postal_code: "72019", state_or_province: "AR", country: "US",
      latitude: 34.634, longitude: -92.699 });
    const orderNote = JSON.parse(calls.find((call) => call.url.pathname === `/v1/orders/${ORDER_ID}/notes`).init.body).internal_notes;
    assert.equal(orderNote.split("\n").at(-1), TYPED_WARNING);
    const lead = calls.filter((call) => call.url.hostname === "services.leadconnectorhq.com");
    assert.equal(lead.length, allowed ? 3 : 0);
    if (allowed) {
      const note = JSON.parse(lead[2].init.body).body;
      assert.equal(note.split("\n").at(-2), "Address: Lot 14 Ridge Road, Benton, AR 72019");
      assert.equal(note.split("\n").at(-1), TYPED_WARNING);
    }
    checkCodeRequests(calls);
    checkLogs();
  } finally { process.env.VERCEL_ENV = "preview"; }
});

test("a late map match wins over the confirmed address and keeps both original notes", async (t) => {
  const checkLogs = logs(t);
  process.env.VERCEL_ENV = "production";
  process.env.GHL_API_TOKEN = "booking-test-token";
  process.env.GHL_LOCATION_ID = "booking-test-location";
  try {
    const calls = fakeAction(t);
    await assert.rejects(startHomeBooking({}, form(booking({ confirmed: TYPED }))), (error) => error.location === FINAL_URL);
    const session = JSON.parse(calls.find((call) => call.url.pathname.endsWith("order-form-sessions")).init.body);
    assert.deepEqual(session.address_data, ADDRESS);
    const notes = calls.filter((call) => call.url.pathname.endsWith("/notes"));
    assert.equal(notes.length, 2);
    for (const note of notes) {
      assert.ok(!note.init.body.includes(TYPED_WARNING));
      assert.ok(!note.init.body.includes(TYPED.street));
    }
    assert.ok(notes[0].init.body.includes("Address: 500 Woodlane St, Little Rock, AR 72201"));
    checkCodeRequests(calls);
    checkLogs();
  } finally { process.env.VERCEL_ENV = "preview"; }
});
