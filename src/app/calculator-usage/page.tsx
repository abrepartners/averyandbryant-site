import type { Metadata } from "next";
import { PLAN_LIMIT, MONTHLY_CAP } from "@/lib/lookup/service";
import { periodKey } from "@/lib/lookup/period";
import { lookupStore } from "@/lib/lookup/server";

// Monitor: the month's lookup count and nothing else. No addresses, no
// visitor data. Alerts at 40 and 45 run outside the site from the public
// count function in the database.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Calculator usage | Avery & Bryant",
  robots: { index: false, follow: false },
};

export default async function CalculatorUsagePage() {
  const store = lookupStore();
  let used: number | null = null;
  if (store) {
    try {
      used = await store.used(periodKey(new Date(), Number(process.env.RENTCAST_BILLING_DAY) || 1));
    } catch {
      used = null;
    }
  }
  return (
    <section className="py-24 md:py-32">
      <div className="mx-auto max-w-[1280px] px-6 md:px-12">
        <p className="font-display text-[clamp(22px,4vw,36px)] font-light text-fg" data-usage>
          {used == null
            ? "The lookup counter is not connected yet."
            : `${used} of ${PLAN_LIMIT} lookups used this month. Live lookups pause at ${MONTHLY_CAP}.`}
        </p>
      </div>
    </section>
  );
}
