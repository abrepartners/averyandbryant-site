import "server-only";
import { PACKAGE_NAMES, type BookingPrices } from "./booking-rules";
import { parseTierTitle, type SizeTier } from "./size-tiers";

// Residential products read live from Aryeo so the website never shows a
// price the booking form doesn't. Aryeo is the source of truth for
// client-facing pricing; nothing here is typed in by hand.
//
// Looked up by product ID, not title: the retired pre-size packages share the
// same names, and the sized copies drop their "(sized)" suffix on rename.
export const PRODUCT_IDS = {
  addVideo: "01a037f8-5f02-70d4-9999-e9f1aad8541d",
  addTwilight: "019f4d85-8cd7-7389-b72f-401d9ee5cd9d",
  addStaging: "01a0380d-75c7-72b3-9317-d762b1eebc64",
  addRush: "01a03812-005e-70a2-9799-f3c3102b41d6",
  launch: "01a14604-b63f-71bc-95f7-8eababbea987",
  domination: "01a14604-e77b-704e-9822-fca50aa9215a",
  takeover: "01a14605-1950-7271-919c-ab527c36dab4",
  // Single services: the main products on the pilot form (B40, 2026-10-19),
  // so the price here is the one the visitor adds there.
  photos: "01a15293-6c9f-71c7-85f8-6fd4834e08f7",
  video: "01a15293-9a91-701f-aa97-8945b1c09f16",
  drone: "01a15295-639c-7229-b6a5-de715c18e456",
  zillow3d: "01a15293-f4b0-7192-ae0e-72607d83b70a",
  floorPlan: "01a15295-9154-712d-8275-1eb1dd98ebc6",
  twilight: "01a15295-f286-71df-8945-5f5167dc6861",
  reel: "01a15295-be26-7027-947d-f968746e6c5a",
} as const;

export type ProductKey = keyof typeof PRODUCT_IDS;

/** A variant as Aryeo names and prices it. Price in cents. */
export type LiveVariant = { id: string; title: string; price: number };

export type LiveProducts = Partial<Record<ProductKey, LiveVariant[]>>;

const API_BASE_URL =
  process.env.ARYEO_API_BASE_URL ?? "https://api.aryeo.com/v1";

type AryeoVariant = { id?: string; title?: string | null; price?: number | null };
type AryeoProduct = { id: string; variants?: AryeoVariant[] };

export async function getLiveProducts(fresh = false): Promise<LiveProducts> {
  const apiKey = process.env.ARYEO_API_KEY;
  if (!apiKey) return {};

  const wanted = new Map<string, ProductKey>(
    (Object.entries(PRODUCT_IDS) as [ProductKey, string][]).map(([key, id]) => [id, key]),
  );
  const out: LiveProducts = {};

  for (let page = 1; page <= 5 && wanted.size > Object.keys(out).length; page++) {
    const res = await fetch(`${API_BASE_URL}/products?per_page=100&page=${page}`, {
      headers: { Authorization: `Bearer ${apiKey}`, Accept: "application/json" },
      ...(fresh ? { cache: "no-store" as const } : { next: { revalidate: 600 } }),
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) {
      console.error("[live-prices] Aryeo products failed", res.status);
      break;
    }
    const body = (await res.json()) as {
      data?: AryeoProduct[];
      links?: { next?: string | null };
    };
    for (const p of body.data ?? []) {
      const key = wanted.get(p.id);
      if (!key) continue;
      const variants: LiveVariant[] = [];
      for (const v of p.variants ?? []) {
        if (typeof v.id === "string" && v.id && typeof v.price === "number" && Number.isSafeInteger(v.price) && v.price >= 0) {
          variants.push({ id: v.id, title: v.title ?? "", price: v.price });
        }
      }
      if (variants.length > 0) out[key] = variants;
    }
    if (!body.links?.next) break;
  }

  return out;
}

/** Size tiers when every variant is a size range, otherwise null. */
export function sizeTiers(variants: LiveVariant[] | undefined): SizeTier[] | null {
  if (!variants?.length) return null;
  const tiers: SizeTier[] = [];
  for (const v of variants) {
    const range = parseTierTitle(v.title);
    if (!range) return null;
    tiers.push({ ...range, price: v.price, variantId: v.id });
  }
  return tiers.sort((a, b) => a.min - b.min);
}

export function optionLabel(title: string): string {
  return title.replace(/\s*[\u2013\u2014]\s*/g, " to ");
}

/** The same catalog shape is used for display and trusted server resolution. */
export function bookingPrices(live: LiveProducts): BookingPrices {
  const packageKeys = ["launch", "domination", "takeover"] as const;
  const services = [
    ["photos", "Listing Photography"], ["video", "Cinematic Property Video"],
    ["drone", "Aerial Drone Photos + Video"], ["zillow3d", "Zillow 3D Tour + Interactive Floor Plan"],
    ["floorPlan", "2D Floor Plan"], ["reel", "Social Listing Reel"], ["twilight", "Real Twilight Shoot"],
  ] as const;
  const addons: BookingPrices["addons"] = {};
  for (const [key, product] of [["video", "addVideo"], ["twilight", "addTwilight"], ["staging", "addStaging"], ["rush", "addRush"]] as const) {
    const variant = live[product]?.[0];
    if (variant) addons[key] = { label: optionLabel(variant.title), price: variant.price, variantId: variant.id };
  }
  return {
    packages: packageKeys.flatMap((key, i) => {
      const tiers = sizeTiers(live[key]);
      return tiers ? [{ name: PACKAGE_NAMES[i], tiers }] : [];
    }),
    singles: services.flatMap(([key, label]) => {
      const variants = live[key];
      if (!variants?.length) return [];
      const tiers = sizeTiers(variants);
      return [{ key, label, tiers, options: tiers ? [] : variants.map((v) => ({ label: optionLabel(v.title), price: v.price, variantId: v.id })) }];
    }),
    addons,
  };
}
