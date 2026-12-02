/**
 * Per-service call calendars: 20 minute phone calls, each with its own intake
 * questions. Separate from the general Free Consultation calendar in
 * consult.ts, which stays the fallback for every other page.
 */
export type ServiceCall = "fsbo" | "builders" | "multifamily" | "commercial";

const BOOKING_BASE = "https://link.averyandbryant.com/widget/bookings/";

export const SERVICE_CALLS: Record<
  ServiceCall,
  { slug: string; name: string; minutes: number; label: string; eyebrow: string }
> = {
  fsbo: {
    slug: "fsbo-call",
    name: "For Sale By Owner Call",
    minutes: 20,
    label: "Book a free call",
    eyebrow: "Free 20-min call",
  },
  builders: {
    slug: "builders-call",
    name: "Builders Call",
    minutes: 20,
    label: "Book a free call",
    eyebrow: "Free 20-min call",
  },
  multifamily: {
    slug: "multifamily-call",
    name: "Multifamily Call",
    minutes: 20,
    label: "Book a free call",
    eyebrow: "Free 20-min call",
  },
  commercial: {
    slug: "commercial-scope-call",
    name: "Commercial Call",
    minutes: 20,
    label: "Book a free call",
    eyebrow: "Free 20-min call",
  },
};

export function serviceCallUrl(service: ServiceCall): string {
  return `${BOOKING_BASE}${SERVICE_CALLS[service].slug}`;
}
