import { tierFor, type ServiceOption, type SingleService, type SizeTier } from "./size-tiers";
import { cleanTyped, type TypedAddress } from "./typed-address";

export const PACKAGE_NAMES = ["Listing Launch Kit", "Listing Domination System", "Market Takeover Blueprint"] as const;
export const HEARD_OPTIONS = ["Booked before", "Realtor", "Google", "Instagram", "Facebook", "TikTok", "YouTube", "Other"] as const;
const [LAUNCH, DOMINATION, TAKEOVER] = PACKAGE_NAMES;
export type BookingPackage = { name: string; tiers: SizeTier[]; inclusions?: string[]; buildsOn?: string };

export function packageBuildsOn(name: string, pricing: { packages: { name: string; valueItems: { label: string }[] }[] }): string | undefined {
  const items = pricing.packages.find((pkg) => pkg.name === name)?.valueItems;
  return PACKAGE_NAMES.find((base) => items?.some((item) => item.label === `Everything in ${base}`));
}
export type AddonKey = "video" | "twilight" | "staging" | "rush";
export type BookingPrices = {
  packages: BookingPackage[];
  singles: SingleService[];
  addons: Partial<Record<AddonKey, ServiceOption>>;
};
export type SinglePick = { key: string; option: string };
export type BookingSelection = {
  sqft: number;
  packageName: string;
  picks: SinglePick[];
  video: boolean;
  twilight: boolean;
  rush: boolean;
  rooms: number;
  occupancy: "" | "Empty" | "Lived in";
};
export type MatchedHome = {
  street_number: string; street_name: string; city: string;
  state_or_province: string; postal_code: string; country: "US";
  latitude: number; longitude: number;
};
export type BookingAnswers = BookingSelection & {
  step: 1 | 2 | 3;
  mode: "packages" | "singles";
  addressText: string;
  access: "" | "Lockbox" | "Door code" | "Someone meets us";
  accessDetail: string;
  gateCode: string;
  flexible: "" | "Yes" | "No";
  note: string;
  music: string;
  heard: "" | typeof HEARD_OPTIONS[number];
  referral: string;
  fullName: string;
  email: string;
  phone: string;
  addressChecked: boolean;
  confirmed?: TypedAddress;
  matched?: { address: MatchedHome; display: string; miles: number; feeCents: number };
};

export function blankBooking(packageName = ""): BookingAnswers {
  return { step: 1, mode: "packages", sqft: 2000, packageName, picks: [], video: false,
    twilight: false, rush: false, rooms: 0, occupancy: "", addressText: "", access: "",
    accessDetail: "", gateCode: "", flexible: "", note: "", music: "", heard: "", referral: "",
    fullName: "", email: "", phone: "", addressChecked: false };
}

/** Accept answers only. Variant IDs and prices never come from the client. */
export function readBooking(value: unknown): BookingAnswers | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Record<string, unknown>;
  const fields = ["packageName", "addressText", "access", "accessDetail", "gateCode", "occupancy", "flexible", "note", "music", "heard", "referral", "fullName", "email", "phone"] as const;
  if (fields.some((key) => typeof v[key] !== "string")) return null;
  if (typeof v.sqft !== "number" || !Number.isFinite(v.sqft) ||
      typeof v.rooms !== "number" || !Number.isInteger(v.rooms) || v.rooms < 0 || v.rooms > 4 ||
      ["video", "twilight", "rush"].some((key) => typeof v[key] !== "boolean") ||
      !Array.isArray(v.picks) || v.picks.length > 20 ||
      v.picks.some((p) => !p || typeof p.key !== "string" || typeof p.option !== "string") ||
      !["", "Lockbox", "Door code", "Someone meets us"].includes(v.access as string) ||
      !["", ...HEARD_OPTIONS].includes(v.heard as string) ||
      !["", "Empty", "Lived in"].includes(v.occupancy as string) ||
      !["", "Yes", "No"].includes(v.flexible as string)) return null;
  const confirmed = cleanTyped(v.confirmed);
  return {
    ...blankBooking(),
    ...(confirmed ? { confirmed } : {}),
    sqft: v.sqft, rooms: v.rooms, video: v.video as boolean, twilight: v.twilight as boolean, rush: v.rush as boolean,
    packageName: (v.packageName as string).slice(0, 100),
    picks: v.picks.map((p) => ({ key: p.key.slice(0, 100), option: p.option.slice(0, 150) })),
    occupancy: v.occupancy as BookingAnswers["occupancy"], access: v.access as BookingAnswers["access"],
    accessDetail: (v.accessDetail as string).slice(0, 80), gateCode: (v.gateCode as string).slice(0, 40),
    flexible: v.flexible as BookingAnswers["flexible"], addressText: (v.addressText as string).trim().slice(0, 200),
    music: (v.music as string).slice(0, 150), heard: v.heard as BookingAnswers["heard"], referral: (v.referral as string).slice(0, 100),
    note: (v.note as string).slice(0, 300), fullName: (v.fullName as string).trim().slice(0, 150),
    email: (v.email as string).trim().slice(0, 254), phone: (v.phone as string).trim().slice(0, 40),
    step: v.step === 2 || v.step === 3 ? v.step : 1,
    mode: v.mode === "singles" ? "singles" : "packages",
  };
}

export function hasVideo(answers: BookingSelection): boolean {
  return answers.packageName === TAKEOVER || answers.video || answers.picks.some((pick) => pick.key === "video");
}

export function noteLines(answers: BookingAnswers, { codes, typedAddress = false }: { codes: boolean; typedAddress?: boolean }): string[] {
  const oneLine = (value: string) => value.replace(/\s+/g, " ").trim();
  const detail = oneLine(answers.accessDetail);
  const gate = oneLine(answers.gateCode);
  const note = oneLine(answers.note);
  const music = oneLine(answers.music);
  const referral = answers.heard === "Realtor" || answers.heard === "Other" ? oneLine(answers.referral) : "";
  let access: string = answers.access;
  if (codes) {
    if (answers.access === "Lockbox") access = `Lockbox, code ${detail || "to come"}`;
    else if (answers.access === "Door code") access = `Door code ${detail || "to come"}`;
    else if (detail) access = `Someone meets us: ${detail}`;
  } else if (detail && (answers.access === "Lockbox" || answers.access === "Door code")) {
    access += ", code on the Aryeo order";
  }
  return [
    "Booking form answers:",
    `Vacant or occupied: ${answers.occupancy === "Empty" ? "Vacant" : "Occupied"}`,
    `How we get in: ${access}`,
    `Gated community code: ${gate ? codes ? gate : "On the Aryeo order" : "None given"}`,
    `Square footage: ${answers.sqft.toLocaleString("en-US")}`,
    ...(note ? [`What to capture or anything we should know: ${note}`] : []),
    ...(hasVideo(answers) ? [`Video music: ${music || "No preference"}`] : []),
    `How did you hear about us: ${answers.heard}${referral ? ` (${referral})` : ""}`,
    `Scheduling flexible: ${answers.flexible}`,
    ...(typedAddress ? ["Address check: not on the map. Typed by the client. Map point is the ZIP center, confirm travel."] : []),
  ];
}

// A single table is used for every coverage decision. The long video and
// photos-55 are deliberately absent, along with real twilight and rush.
export const COVERAGE: Record<string, readonly string[]> = {
  [LAUNCH]: ["photos-25", "drone-photos", "floor-plan"],
  [DOMINATION]: ["photos-25", "drone-photos", "floor-plan", "photos-40", "drone", "zillow-3d", "reel", "virtual-twilight"],
  [TAKEOVER]: ["photos-25", "drone-photos", "floor-plan", "photos-40", "drone", "zillow-3d", "reel", "virtual-twilight", "video", "staging"],
};
export const covers = (name: string, key: string) => COVERAGE[name]?.includes(key) ?? false;
export function coverageKey(pick: SinglePick): string {
  if (pick.key === "photos") return `photos-${pick.option.match(/\b(25|40|55)\b/)?.[1] ?? "unknown"}`;
  if (pick.key === "video") return /\b120\b/.test(pick.option) ? "long-video" : /\b60\b/.test(pick.option) ? "video" : "unknown-video";
  return ({ floorPlan: "floor-plan", zillow3d: "zillow-3d", twilight: "real-twilight" } as Record<string, string>)[pick.key] ?? pick.key;
}
export function money(cents: number): string {
  return `$${(cents / 100).toLocaleString("en-US", { minimumFractionDigits: cents % 100 ? 2 : 0, maximumFractionDigits: 2 })}`;
}
export function travelNote(answers: BookingAnswers, total: number): { order: string; bar: string | null; deposit: string } | null {
  const half = `Half is due when you book: ${money(total / 2)} plus tax`;
  const rest = " The rest is due before downloads.";
  if (answers.confirmed) return { order: "Plus travel. We'll confirm it for this address.", bar: "plus travel, we'll confirm",
    deposit: `${half} and half of any travel fee.${rest}` };
  if (!answers.addressChecked || !answers.matched) return null;
  const fee = answers.matched.feeCents;
  return fee > 0
    ? { order: `Plus about ${money(fee)} travel, added when you pick a time.`, bar: `plus about ${money(fee)} travel`,
      deposit: `${half} and half of the travel fee (about ${money(fee / 2)}).${rest}` }
    : { order: "Travel is free for this address.", bar: null, deposit: `${half}.${rest}` };
}

export function switchToSingles(answers: BookingAnswers, prices: BookingPrices): BookingAnswers {
  const picks = [...answers.picks];
  if (answers.twilight && !picks.some((pick) => pick.key === "twilight")) {
    const service = prices.singles.find((single) => single.key === "twilight");
    const pick = service && { key: service.key, option: service.tiers ? "" : service.options[0]?.label };
    if (pick && pick.option !== undefined && pickOption({ ...pick, option: pick.option }, answers.sqft, prices)) {
      picks.push({ ...pick, option: pick.option });
    }
  }
  return { ...answers, mode: "singles", packageName: "", twilight: false, picks };
}
export function pickOption(pick: SinglePick, sqft: number, prices: BookingPrices): ServiceOption | null {
  const service = prices.singles.find((s) => s.key === pick.key);
  if (!service) return null;
  if (service.tiers) {
    const tier = tierFor(service.tiers, sqft);
    return pick.option === "" && tier ? { label: "", price: tier.price, variantId: tier.variantId } : null;
  }
  return service.options.find((o) => o.label === pick.option) ?? null;
}
export type OrderLine = { id: string; label: string; cents: number; removable: boolean; variantId: string; quantity: number };
export function orderLines(state: BookingSelection, prices: BookingPrices): OrderLine[] {
  const lines: OrderLine[] = [];
  if (state.sqft < 500 || state.sqft > 10000) return lines;
  if (state.packageName) {
    const tier = tierFor(prices.packages.find((p) => p.name === state.packageName)?.tiers, state.sqft);
    if (tier) lines.push({ id: "package", label: state.packageName, cents: tier.price, removable: true, variantId: tier.variantId, quantity: 1 });
  } else {
    for (const pick of state.picks) {
      const option = pickOption(pick, state.sqft, prices);
      const service = prices.singles.find((s) => s.key === pick.key);
      if (option && service) lines.push({ id: `single:${pick.key}`, label: service.label + (pick.option ? `, ${pick.option}` : ""), cents: option.price, removable: true, variantId: option.variantId, quantity: 1 });
    }
  }
  for (const key of ["video", "twilight", "rush", "staging"] as const) {
    const option = prices.addons[key];
    const quantity = key === "staging" ? (state.occupancy === "Empty" ? state.rooms : 0) : state[key] ? 1 : 0;
    if (!option || !quantity || covers(state.packageName, key === "twilight" ? "real-twilight" : key) ||
        (key === "twilight" && !state.packageName && state.picks.some((pick) => pick.key === "twilight"))) continue;
    const label = { video: "Cinematic video", twilight: "Real twilight shoot", rush: "Rush delivery, 6 hours", staging: `${quantity} staged ${quantity === 1 ? "room" : "rooms"}` }[key];
    lines.push({ id: key, label, cents: option.price * quantity, removable: true, variantId: option.variantId, quantity });
  }
  return lines;
}
export const totalCents = (state: BookingSelection, prices: BookingPrices) => orderLines(state, prices).reduce((sum, line) => sum + line.cents, 0);

export type Suggestion = { kind: "upgrade" | "video" | "staging"; to?: string; title: string; body: string; button: string };
export function suggestFor(state: BookingSelection & { step?: number }, prices: BookingPrices): Suggestion | null {
  if (state.sqft < 500 || state.sqft > 10000) return null;
  if (state.step === 2) {
    const staging = prices.addons.staging;
    if (state.occupancy !== "Empty" || covers(state.packageName, "staging") || !staging) return null;
    return { kind: "staging", title: `Stage the empty rooms, ${money(staging.price)} each`,
      body: "We add furniture to the photos, so buyers see how a room lives.",
      button: state.rooms === 0 ? "Add a room" : state.rooms === 4 ? "4 rooms added. Tap for none" : `${state.rooms} ${state.rooms === 1 ? "room" : "rooms"} added. Tap for one more` };
  }
  if (state.step && state.step !== 1) return null;
  const price = (name: string) => tierFor(prices.packages.find((p) => p.name === name)?.tiers, state.sqft)?.price;
  const current = price(state.packageName);
  if (state.packageName === LAUNCH) {
    const next = price(DOMINATION);
    const reel = prices.singles.find((s) => s.key === "reel");
    const reelPrice = reel?.tiers ? tierFor(reel.tiers, state.sqft)?.price : reel?.options[0]?.price;
    if (current === undefined || next === undefined || reelPrice === undefined || !covers(DOMINATION, "reel")) return null;
    return { kind: "upgrade", to: DOMINATION, title: `Step up to Domination for ${money(next - current)} more`,
      body: `A reel alone is ${money(reelPrice)}. This adds a reel, the 3D tour, drone video, more photos and a dusk image.`, button: "Switch to Domination" };
  }
  if (state.packageName === DOMINATION && !covers(state.packageName, "video")) {
    const video = prices.addons.video;
    if (current === undefined || !video) return null;
    if (!state.video) return { kind: "video", title: `Add the cinematic video, ${money(video.price)}`,
      body: "A 60 second film of the home. It's the main thing this package doesn't include.", button: "Add the video" };
    const next = price(TAKEOVER);
    const extra = next === undefined ? 0 : next - current - video.price;
    if (extra > 0 && covers(TAKEOVER, "video")) return { kind: "upgrade", to: TAKEOVER, title: `Get Takeover for ${money(extra)} more`,
      body: "It includes this video, plus 3 more reels, 3 staged rooms and a property website.", button: "Switch to Takeover" };
    return null;
  }
  if (state.packageName || !state.picks.length) return null;
  const keys = state.picks.map(coverageKey);
  if (state.twilight) keys.push("real-twilight");
  if (state.rush) keys.push("rush");
  if (state.video) keys.push("video");
  if (state.occupancy === "Empty" && state.rooms) keys.push(state.rooms > 3 ? "staging-4" : "staging");
  const options = state.picks.map((p) => pickOption(p, state.sqft, prices));
  if (options.some((p) => !p)) return null;
  const name = PACKAGE_NAMES.find((name) => keys.every((key) => covers(name, key)) && price(name) !== undefined);
  if (!name) return null;
  const extra = price(name)! - totalCents(state, prices);
  if (extra > 110 * 100) return null;
  return { kind: "upgrade", to: name,
    title: extra > 0 ? `For ${money(extra)} more, get the ${name}` : extra === 0 ? `${name} has all of this for the same price` : `${name} has all of this for ${money(-extra)} less`,
    body: "It covers everything you picked, plus more.", button: "Switch to the package" };
}

/** Strict resolution prevents a stale or unknown pick from silently disappearing. */
export function resolveOrderItems(state: BookingSelection, prices: BookingPrices): { product_variant_id: string; quantity: number }[] {
  if (!Number.isInteger(state.sqft) || state.sqft < 500 || state.sqft > 10000 ||
      (!state.packageName && !state.picks.length) || (state.packageName && state.picks.length) ||
      new Set(state.picks.map((p) => p.key)).size !== state.picks.length ||
      !Number.isInteger(state.rooms) || state.rooms < 0 || state.rooms > 4) throw new Error("Invalid picks");
  if (state.packageName && !tierFor(prices.packages.find((p) => p.name === state.packageName)?.tiers, state.sqft)) throw new Error("Unknown package");
  if (state.picks.some((p) => !pickOption(p, state.sqft, prices))) throw new Error("Unknown service");
  for (const key of ["video", "twilight", "rush", "staging"] as const) {
    const active = key === "staging" ? state.occupancy === "Empty" && state.rooms > 0 : state[key];
    if (active && !covers(state.packageName, key === "twilight" ? "real-twilight" : key) && !prices.addons[key]) throw new Error("Unavailable add-on");
  }
  return orderLines(state, prices).map((line) => {
    if (!line.variantId) throw new Error("Missing variant");
    return { product_variant_id: line.variantId, quantity: line.quantity };
  });
}

export function answerErrors(state: BookingAnswers, step: 2 | 3): Record<string, string> {
  const errors: Record<string, string> = {};
  if (step === 2) {
    if (!state.addressText.trim()) errors.addressText = "Add the address so we can find the home.";
    if (!state.access) errors.access = "Pick one. You can change it later.";
    if (!state.occupancy) errors.occupancy = "Pick one so we know what to expect.";
    if (!state.flexible) errors.flexible = "Pick one.";
  } else {
    if (!state.fullName.trim()) errors.fullName = "Add your name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(state.email.trim())) errors.email = "Add an email we can confirm to.";
    if (!/^\d{10}$/.test(phoneDigits(state.phone))) errors.phone = "Add a 10-digit phone number.";
    if (!state.heard) errors.heard = "Pick one.";
  }
  return errors;
}
export function phoneDigits(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  return digits.length === 11 && digits.startsWith("1") ? digits.slice(1) : digits;
}
