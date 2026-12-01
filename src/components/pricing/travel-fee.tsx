import Link from "next/link";
import {
  FREE_TRAVEL_MILES,
  SALES_TAX_LABEL,
  STUDIO_AREA,
  TRAVEL_EXAMPLE,
  TRAVEL_TIERS,
  formatDollars,
  tierMilesLabel,
} from "@/lib/travel-fee";

/**
 * Travel and tax, shown before the booking form. Every number reads from
 * src/lib/travel-fee.ts, including the worked example.
 */
export function TravelFee({
  id,
  className = "",
}: {
  /** Anchor id, e.g. "travel". Leave unset when a wrapping section owns it. */
  id?: string;
  className?: string;
}) {
  return (
    <div
      id={id}
      className={`scroll-mt-24 rounded border border-white/10 bg-[rgba(17,17,17,0.5)] p-6 md:p-8 ${className}`}
    >
      <p className="text-[10px] uppercase tracking-[0.3em] text-crimson-text">
        Before you book
      </p>
      <h2 className="mt-3 font-display text-2xl font-medium text-fg">
        Travel and tax
      </h2>
      <p className="mt-3 text-sm leading-relaxed text-fg-secondary">
        Package prices do not include travel or tax. Travel is based on driving
        miles from our studio in {STUDIO_AREA}. Within {FREE_TRAVEL_MILES} miles
        there is no travel fee.
      </p>

      <div className="mt-6 overflow-x-auto">
        <table className="w-full min-w-[260px] border-collapse text-sm">
          <caption className="sr-only">Travel fee by driving miles</caption>
          <thead>
            <tr className="border-b border-white/10 text-left">
              <th
                scope="col"
                className="py-2 pr-4 text-[10px] font-medium uppercase tracking-[0.2em] text-fg-secondary"
              >
                Driving miles
              </th>
              <th
                scope="col"
                className="py-2 text-right text-[10px] font-medium uppercase tracking-[0.2em] text-fg-secondary"
              >
                Travel fee
              </th>
            </tr>
          </thead>
          <tbody>
            {TRAVEL_TIERS.map((tier) => (
              <tr key={tier.minMiles} className="border-b border-white/5">
                <td className="py-2.5 pr-4 text-fg-strong">
                  {tierMilesLabel(tier)}
                </td>
                <td className="py-2.5 text-right font-semibold tabular-nums text-fg-strong">
                  {formatDollars(tier.fee)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="mt-5 text-sm leading-relaxed text-fg-strong">
        Sales tax of {SALES_TAX_LABEL} is added at checkout, on the package and
        the travel fee.
      </p>
      <p
        data-testid="travel-example"
        className="mt-3 border-l-2 border-white/10 pl-3 text-[13px] leading-relaxed text-fg-secondary"
      >
        Example: {TRAVEL_EXAMPLE.sentence}
      </p>
    </div>
  );
}

/** One line near package cards, pointing at the travel table on /pricing. */
export function TravelNote({ className = "" }: { className?: string }) {
  return (
    <p className={`text-sm text-fg-secondary ${className}`}>
      More than {FREE_TRAVEL_MILES} miles from {STUDIO_AREA}? A travel fee
      applies.{" "}
      <Link
        href="/pricing#travel"
        className="text-crimson-text underline underline-offset-4 transition-colors hover:text-white"
      >
        See travel fees
      </Link>
    </p>
  );
}
