/**
 * RentCast's quota resets on the billing date (the day the plan was
 * activated), not on the 1st. RENTCAST_BILLING_DAY (1 to 28) lines our
 * counter up with theirs; the key is the date the current period started.
 */
export function periodKey(now: Date, billingDay = 1): string {
  const day = Math.min(28, Math.max(1, Math.floor(billingDay) || 1));
  let y = now.getUTCFullYear();
  let m = now.getUTCMonth();
  if (now.getUTCDate() < day) {
    m -= 1;
    if (m < 0) {
      m = 11;
      y -= 1;
    }
  }
  return `${y}-${String(m + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/** Visitor limits are per calendar day in Central time. */
export function centralDay(now: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Chicago",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}
