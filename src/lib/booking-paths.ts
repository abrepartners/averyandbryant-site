import { serviceCallUrl, type ServiceCall } from "./service-calls";

export const ORDER_FORM_BASE = "https://homes.averyandbryant.com/order-forms";

export const ORDER_FORMS = {
  // Residential goes to the 2026 pilot form (checklist D017, 2026-10-13).
  // Legacy residential form 01918da6-2d38-7375-8fe1-96d7d74f812a stays live for
  // existing clients via Jarvis; the site sends new visitors to the new card.
  "real-estate": "01a03823-e64f-7178-b97b-af50681d3f8d",
  builders: "01914ab4-8713-72aa-b503-63ed6d4a11a5",
  "airbnb-rentals": "01918dcc-0824-72a8-abbe-61a9c9d9edb1",
  "lot-land": "d6f632d8-1b59-4163-a63a-aeff8decce83",
  "multi-family": "01914ab7-5488-710c-b2c9-62a929eed936",
} as const;

export type Vertical = keyof typeof ORDER_FORMS;

export function orderFormUrl(vertical: Vertical): string {
  const approved = vertical === "real-estate" ? NEW_REAL_ESTATE_FORM_URL : vertical === "builders" ? NEW_BUILDERS_FORM_URL : vertical === "multi-family" ? NEW_MULTIFAMILY_FORM_URL : null;
  return approved ?? `${ORDER_FORM_BASE}/${ORDER_FORMS[vertical]}`;
}

export type CalendarService = "consult" | "branding" | "headshot" | "demo";

export const WIDGET = "https://api.leadconnectorhq.com/widget/booking/";

export const CALENDARS: Record<
  CalendarService,
  { id: string; name: string; minutes: number; label: string }
> = {
  consult: {
    id: "FYjHtkIcX1ebCSfCxQVc",
    name: "Free Consultation",
    minutes: 30,
    label: "Book a free call",
  },
  branding: {
    id: "EKH4HxgbERedxeFNlime",
    name: "Brand Strategy Call",
    minutes: 30,
    label: "Book a brand strategy call",
  },
  headshot: {
    id: "aVdEBx1EGu91cOjXFgfb",
    name: "Headshot Session",
    minutes: 30,
    label: "Book a headshot session",
  },
  demo: {
    id: "WVAt2apw8OvHjLQpKoZh",
    name: "AI Demo Call",
    minutes: 15,
    label: "Book a 15-minute demo",
  },
};


// Replace each named destination when its new form is approved.
export const NEW_REAL_ESTATE_FORM_URL: string | null = null;
export const NEW_MULTIFAMILY_FORM_URL: string | null = null;
export const NEW_BUILDERS_FORM_URL: string | null = null;
export const NEW_COMMERCIAL_FORM_URL: string | null = null;
export const NEW_FSBO_FORM_URL: string | null = null;
export const NEW_ZILLOW_FORM_URL: string | null = null;
export const ZILLOW_SHOWCASE_FORM_URL: string | null = null;
export const SELF_STORAGE_FORM_URL: string | null = "https://homes.averyandbryant.com/order-forms/01a1b2d7-8a3e-73e6-8315-817e7ffdba29";
export const DEPOSIT_COPY = "A 50% deposit is taken when you book. Sales tax is added at checkout.";
export const CALL_DESTINATIONS = {
  consult: `${WIDGET}${CALENDARS.consult.id}`,
  branding: `${WIDGET}${CALENDARS.branding.id}`,
  headshot: `${WIDGET}${CALENDARS.headshot.id}`,
  demo: `${WIDGET}${CALENDARS.demo.id}`,
  fsbo: serviceCallUrl("fsbo"),
  builders: serviceCallUrl("builders"),
  multifamily: serviceCallUrl("multifamily"),
  commercial: serviceCallUrl("commercial"),
};
export function callPath(service: CalendarService | ServiceCall): string {
  return `/call/${service}`;
}
export function bookingPath(vertical: Vertical): string {
  if (vertical === "multi-family") return NEW_MULTIFAMILY_FORM_URL ?? callPath("multifamily");
  if (vertical === "builders") return NEW_BUILDERS_FORM_URL ?? callPath("builders");
  if (vertical === "real-estate") return "/book/home";
  return `/order/${vertical}`;
}
