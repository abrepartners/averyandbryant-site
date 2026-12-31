import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { registerHooks } from "node:module";
import { fileURLToPath } from "node:url";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";
import { CALL_DESTINATIONS } from "../src/lib/booking-paths.ts";
import { PASSTHROUGH_KEYS, destinationFor } from "../src/lib/call-redirect.ts";

const pageUrl = new URL("../src/app/call/branding/page.tsx", import.meta.url);

registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith("@/")) {
      const file = new URL(`../src/${specifier.slice(2)}`, import.meta.url);
      return next(`${file.href}${existsSync(`${fileURLToPath(file)}.tsx`) ? ".tsx" : ".ts"}`, context);
    }
    return next(["next/script", "next/server"].includes(specifier) ? `${specifier}.js` : specifier, context);
  },
  load(url, context, next) {
    if (url.endsWith(".tsx")) {
      return {
        format: "module",
        source: ts.transpileModule(readFileSync(new URL(url), "utf8"), {
          compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext },
        }).outputText,
        shortCircuit: true,
      };
    }
    return next(url, context);
  },
});

const { default: BrandingCallPage, metadata } = await import(pageUrl.href);
const { GET } = await import("../src/app/call/[service]/route.ts");

async function calendarUrl(searchParams) {
  const html = renderToStaticMarkup(await BrandingCallPage({ searchParams: Promise.resolve(searchParams) }));
  const src = html.match(/<iframe[^>]*src="([^"]+)"/)?.[1];
  assert.ok(src, "Page renders its calendar iframe on the server");
  return new URL(src.replaceAll("&amp;", "&"));
}

test("branding has its own page and retains the helper destination", async () => {
  assert.ok(existsSync(pageUrl));
  assert.ok(existsSync(new URL("../src/app/call/[service]/route.ts", import.meta.url)));
  assert.equal((await calendarUrl({})).href, CALL_DESTINATIONS.branding);
  assert.equal(destinationFor("branding", new URLSearchParams()).href, CALL_DESTINATIONS.branding);
});

test("branding iframe passes only allowed keys and caps every value", async () => {
  const values = Object.fromEntries(PASSTHROUGH_KEYS.map((key) => [key, `${key} & /? ${"x".repeat(120)}`]));
  const url = await calendarUrl({ ...values, redirect: "https://example.com", email: "private@example.com", utm_extra: "drop" });
  assert.equal(url.origin + url.pathname, CALL_DESTINATIONS.branding);
  assert.deepEqual([...url.searchParams.keys()], PASSTHROUGH_KEYS);
  for (const key of PASSTHROUGH_KEYS) assert.equal(url.searchParams.get(key), values[key].slice(0, 100));
});

test("branding iframe uses the first repeated value and omits empty values", async () => {
  const url = await calendarUrl({ interest: ["branding", "ignored"], source: ["", "ignored"], utm_source: "", utm_medium: undefined });
  assert.equal(url.search, "?interest=branding");
});

test("other call services still return 307 from the route handler", async () => {
  for (const [service, destination] of Object.entries(CALL_DESTINATIONS)) {
    if (service === "branding") continue;
    const response = await GET(
      { nextUrl: new URL(`https://www.averyandbryant.com/call/${service}?source=test&redirect=drop`) },
      { params: Promise.resolve({ service }) },
    );
    assert.equal(response.status, 307, service);
    const expected = new URL(destination);
    expected.searchParams.set("source", "test");
    assert.equal(response.headers.get("location"), expected.href, service);
  }
});

test("branding metadata uses its canonical address and a large absolute share image", () => {
  assert.equal(metadata.alternates.canonical, "/call/branding");
  assert.equal(metadata.openGraph.url, "/call/branding");
  assert.equal(metadata.openGraph.siteName, "Avery & Bryant");
  assert.equal(metadata.openGraph.type, "website");
  assert.equal(metadata.twitter.card, "summary_large_image");
  const image = metadata.openGraph.images[0];
  assert.equal(image.url, "https://www.averyandbryant.com/og/call-branding.jpg");
  assert.equal(image.width, 1200);
  assert.equal(image.height, 630);
  assert.ok(image.alt);
  assert.deepEqual(metadata.twitter.images, metadata.openGraph.images);
});
