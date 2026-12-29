import "server-only";
import type { CustomerInput } from "./aryeo";
import type { MatchedHome } from "./booking-rules";
import { ORDER_FORMS } from "./order-forms";

type Stage = "session" | "open" | "items";
export class BookingHandoffError extends Error {
  stage: Stage;
  status: number;
  constructor(stage: Stage, status = 0) {
    super(`Booking handoff failed: ${stage}`);
    this.name = "BookingHandoffError";
    this.stage = stage;
    this.status = status;
  }
}
export type HandoffInput = {
  address: MatchedHome;
  customer?: CustomerInput;
  items: { product_variant_id: string; quantity: number }[];
  /** Intake answers for the team, added to the order's internal notes. */
  note?: string;
};

/** Aryeo documents no limit; the vault says 2,550. Stay under both. */
export const NOTE_LIMIT = 2500;

/** Adds our block under whatever is already there. Null when it will not fit. */
export function mergeNotes(existing: unknown, block: string): string | null {
  const before = typeof existing === "string" ? existing.trimEnd() : "";
  const room = NOTE_LIMIT - (before ? before.length + 2 : 0);
  if (!block.trim() || room < 40) return null;
  const added = block.trim().slice(0, room);
  return before ? `${before}\n\n${added}` : added;
}

// The notes call replaces the whole field, so read first and add. A failure
// here never blocks the booking: the same answers are on the CRM contact.
async function addOrderNote(api: string, headers: Record<string, string>, orderId: string, block: string, fetcher: typeof fetch) {
  let status = 0;
  try {
    const read = await fetcher(`${api}/orders/${orderId}`, { method: "GET", headers, cache: "no-store", signal: AbortSignal.timeout(10000) });
    status = read.status;
    if (!read.ok) throw new Error();
    const merged = mergeNotes((await read.json())?.data?.internal_notes, block);
    if (!merged) throw new Error();
    const write = await fetcher(`${api}/orders/${orderId}/notes`, { method: "PUT", headers, cache: "no-store", signal: AbortSignal.timeout(10000),
      body: JSON.stringify({ internal_notes: merged }) });
    status = write.status;
    if (!write.ok) throw new Error();
  } catch {
    console.error("[book/home] order note failed", status);
  }
}
export async function bookingHandoff(input: HandoffInput, fetcher: typeof fetch = fetch): Promise<string> {
  let stage: Stage = "session";
  let status = 0;
  try {
    const api = process.env.ARYEO_API_BASE_URL ?? "https://api.aryeo.com/v1";
    const key = process.env.ARYEO_API_KEY;
    if (!key || !Number.isFinite(input.address.latitude) || !Number.isFinite(input.address.longitude)) throw new Error();
    const headers = { Authorization: `Bearer ${key}`, "Content-Type": "application/json", Accept: "application/json" };
    const session = await fetcher(`${api}/order-form-sessions`, {
      method: "POST", headers, cache: "no-store", signal: AbortSignal.timeout(10000),
      body: JSON.stringify({ order_form_id: ORDER_FORMS["real-estate"], address_data: { ...input.address, street_number: input.address.street_number || undefined },
        ...(input.customer ? { customer_data: input.customer } : {}) }),
    });
    status = session.status;
    if (!session.ok) throw new Error();
    const body = await session.json();
    const sessionUrl = new URL(body.data.url);
    if (sessionUrl.protocol !== "https:") throw new Error();
    stage = "open";
    status = 0;
    const opened = await fetcher(sessionUrl.href, { method: "GET", redirect: "follow", cache: "no-store", signal: AbortSignal.timeout(10000),
      headers: { "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36", Accept: "text/html" } });
    status = opened.status;
    if (!opened.ok) throw new Error();
    const finalUrl = new URL(opened.url);
    const orderId = finalUrl.searchParams.get("order_id");
    if (finalUrl.protocol !== "https:" || !orderId || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(orderId)) throw new Error();
    stage = "items";
    for (const item of input.items) {
      status = 0;
      const res = await fetcher(`${api}/order-items`, { method: "POST", headers, cache: "no-store", signal: AbortSignal.timeout(10000),
        body: JSON.stringify({ order_id: orderId, product_variant_id: item.product_variant_id, quantity: item.quantity }) });
      status = res.status;
      if (status !== 201) throw new Error();
    }
    if (input.note) await addOrderNote(api, headers, orderId, input.note, fetcher);
    return finalUrl.href;
  } catch {
    console.error("[book/home] handoff failed", stage, status);
    throw new BookingHandoffError(stage, status);
  }
}
