"use server";

import { redirect } from "next/navigation";
import { orderFormUrl } from "@/lib/order-forms";
import { AryeoApiError, createOrderFormSession, shouldPrefill, type CustomerInput } from "@/lib/aryeo";
import { geocode } from "@/lib/geocode";
import { travelEstimate } from "@/lib/travel";
import { bookingPrices, getLiveProducts } from "@/lib/live-prices";
import { answerErrors, noteLines, orderLines, phoneDigits, readBooking, resolveOrderItems, type BookingAnswers, type BookingPrices } from "@/lib/booking-rules";
import { bookingHandoff } from "@/lib/booking-handoff";
import { upsertContact, addTags, addContactNote } from "@/lib/ghl";
import { cleanTyped, guessAddress, typedDisplay, typedHome, type TypedAddress } from "@/lib/typed-address";
import zipCenters from "../../../../data/ar-zip-centers.json" with { type: "json" };

export type HomeBookingState = { error?: string; fallbackUrl?: string };

export async function checkAddress(address: string) {
  const clean = typeof address === "string" ? address.trim().slice(0, 200) : "";
  if (!clean) return { status: "none" as const, guess: guessAddress(clean) };
  const result = await geocode(clean);
  return result.status === "match" ? { ...result, ...travelEstimate(result.address) } : { ...result, guess: guessAddress(clean) };
}

export async function confirmTypedAddress(value: unknown): Promise<{ ok: true; typed: TypedAddress } | { ok: false; reason: "invalid" | "zip" }> {
  const typed = cleanTyped(value);
  if (!typed) return { ok: false, reason: "invalid" };
  if (!typedHome(typed, zipCenters)) return { ok: false, reason: "zip" };
  return { ok: true, typed };
}

function str(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

// Older open tabs still submit separate contact fields. Keep their privacy
// contract while the new form submits and validates a single booking object.
async function legacyContactBooking(formData: FormData): Promise<HomeBookingState> {
  const email = str(formData, "email");
  if (!email) return { error: "Email is required." };
  if (!str(formData, "phone")) return { error: "Phone is required." };
  const customer = { email, first_name: str(formData, "first_name") || undefined,
    last_name: str(formData, "last_name") || undefined, phone: str(formData, "phone") || undefined };
  if (!(await shouldPrefill(customer))) redirect(orderFormUrl("real-estate"));
  let url: string;
  try {
    url = await createOrderFormSession({ vertical: "real-estate", customer });
  } catch (error) {
    if (error instanceof AryeoApiError) {
      console.error("[book/home] session failed", error.status);
      url = orderFormUrl("real-estate");
    } else {
      console.error("[book/home] session failed");
      return { error: "We couldn't start your order. Please try again or call (501) 502-2925." };
    }
  }
  redirect(url);
}

function orderNote(answers: BookingAnswers, typedAddress: boolean): string {
  return noteLines(answers, { codes: true, typedAddress }).join("\n");
}

function crmNote(answers: BookingAnswers, prices: BookingPrices, address: string, typedAddress: boolean): string {
  const lines = noteLines(answers, { codes: false, typedAddress });
  const addressCheck = typedAddress ? lines.pop() : undefined;
  return [
    ...lines,
    `Picks: ${orderLines(answers, prices).map((line) => line.label).join(", ")}`,
    `Address: ${address}`,
    ...(addressCheck ? [addressCheck] : []),
  ].join("\n");
}

async function saveLead(answers: BookingAnswers, prices: BookingPrices, customer: CustomerInput, address: string, typedAddress: boolean) {
  let expired = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      (async () => {
        const result = await upsertContact({ firstName: customer.first_name, lastName: customer.last_name,
          email: customer.email, phone: customer.phone, source: "site-booking-form" });
        if (expired) return;
        const id = result.contact?.id;
        if (!id) throw new Error();
        await addTags(id, ["booking-started"]);
        if (expired) return;
        await addContactNote(id, crmNote(answers, prices, address, typedAddress));
      })(),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => { expired = true; reject(new Error()); }, 5000);
      }),
    ]);
  } catch {
    console.error("[book/home] lead save failed");
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function startHomeBooking(_prev: HomeBookingState, formData: FormData): Promise<HomeBookingState> {
  if (!formData.has("booking")) return legacyContactBooking(formData);
  let answers: BookingAnswers | null;
  try {
    const raw = str(formData, "booking");
    if (raw.length > 10000) return { error: "Check your answers and try again." };
    answers = readBooking(JSON.parse(raw));
  } catch {
    return { error: "Check your answers and try again." };
  }
  if (!answers) return { error: "Check your answers and try again." };
  if (!answers.packageName && !answers.picks.length) return { error: "Choose a package or a single service." };
  if (!Number.isInteger(answers.sqft) || answers.sqft < 500 || answers.sqft > 10000) return { error: "Enter a home size from 500 to 10,000 sq ft." };
  const errors = { ...answerErrors(answers, 3), ...answerErrors(answers, 2) };
  if (Object.keys(errors).length) return { error: Object.values(errors)[0] };
  let prices: BookingPrices;
  let items: ReturnType<typeof resolveOrderItems>;
  try {
    prices = bookingPrices(await getLiveProducts(true));
    items = resolveOrderItems(answers, prices);
  } catch {
    return { error: "Your picks are not available at this size right now. Go back and choose them again." };
  }
  const mapped = await geocode(answers.addressText);
  const typed = mapped.status === "match" ? null : cleanTyped(answers.confirmed);
  const address = mapped.status === "match" ? mapped.address : typed ? typedHome(typed, zipCenters) : null;
  if (!address) return { fallbackUrl: orderFormUrl("real-estate"), error: "We couldn't place that address on the map, so your picks can't carry over. You can still book on the full form." };
  const display = mapped.status === "match" ? mapped.display : typedDisplay(typed!);
  const typedAddress = mapped.status !== "match";
  const [first_name, ...last] = answers.fullName.split(/\s+/);
  const customer: CustomerInput = { first_name, last_name: last.join(" ") || undefined, email: answers.email, phone: phoneDigits(answers.phone) };
  const allowed = await shouldPrefill(customer);
  if (allowed && process.env.VERCEL_ENV === "production") await saveLead(answers, prices, customer, display, typedAddress);
  let finalUrl: string;
  try {
    finalUrl = await bookingHandoff({ address, items, note: orderNote(answers, typedAddress), ...(allowed ? { customer } : {}) });
  } catch {
    return { fallbackUrl: orderFormUrl("real-estate"), error: "We couldn't carry your picks over. You can still book on the full form and choose them there." };
  }
  redirect(finalUrl);
}
