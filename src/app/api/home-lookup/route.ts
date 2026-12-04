import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { runLookup, MESSAGES } from "@/lib/lookup/service";
import { lookupConfig, lookupDeps, lookupStore, visitorKeys } from "@/lib/lookup/server";

// POST { address, website } -> live payload or "manual" with a plain message.
// The RentCast key stays on this server; the browser never calls RentCast.
export const dynamic = "force-dynamic";

const MAX_BODY = 2048;
const COOKIE = "ab_lv";

function sameOrigin(req: NextRequest): boolean {
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export async function POST(req: NextRequest) {
  const bad = () =>
    NextResponse.json({ mode: "manual", reason: "bad-request", message: MESSAGES["bad-request"] }, { status: 400 });
  if (!sameOrigin(req)) return bad();
  if (!(req.headers.get("content-type") ?? "").includes("application/json")) return bad();
  const declared = Number(req.headers.get("content-length") ?? 0);
  if (declared > MAX_BODY) return bad();
  const text = await req.text();
  if (text.length > MAX_BODY) return bad();
  let body: { address?: unknown; website?: unknown };
  try {
    body = JSON.parse(text);
  } catch {
    return bad();
  }
  if (typeof body.address !== "string") return bad();

  const cookieId = req.cookies.get(COOKIE)?.value ?? randomUUID();
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown";

  const store = lookupStore();
  const result = await runLookup(
    {
      address: body.address,
      honeypot: typeof body.website === "string" ? body.website : "",
      visitorKeys: visitorKeys(ip, cookieId),
    },
    lookupConfig(store),
    store ? lookupDeps(store) : (null as never),
  );

  const res = NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
  if (!req.cookies.get(COOKIE)) {
    res.cookies.set(COOKIE, cookieId, {
      httpOnly: true,
      sameSite: "strict",
      secure: process.env.NODE_ENV === "production" && req.nextUrl.protocol === "https:",
      path: "/api/home-lookup",
      maxAge: 60 * 60 * 24 * 365,
    });
  }
  return res;
}
