import { callPath, type CalendarService } from "./booking-paths";
export { CALENDARS, type CalendarService } from "./booking-paths";
export function calendarUrlFor(service: CalendarService, interest?: string): string {
  const specific = interest === "multi-family" ? "multifamily" : interest;
  const path = service === "consult" && (specific === "commercial" || specific === "builders" || specific === "multifamily" || specific === "fsbo") ? callPath(specific) : callPath(service);
  return interest ? `${path}?interest=${encodeURIComponent(interest)}` : path;
}
export const CONSULT_BASE = callPath("consult");
export function consultUrl(interest?: string): string {
  return calendarUrlFor("consult", interest);
}
export const STUDIO_BOOKING_URL = "https://www.gettothespot.com";
export const CONSULT_EMAIL = "book@averyandbryant.com";
export function requestUrl(subject: string): string {
  return `mailto:${CONSULT_EMAIL}?subject=${encodeURIComponent(subject)}`;
}
