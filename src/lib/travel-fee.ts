import { realEstatePricing } from "./pricing";

/**
 * Travel fee and sales tax, shown before anyone books.
 *
 * Source: the booking system's admin, read 2026-11-30. The booking form adds
 * the travel fee after the scheduling step, so the site has to say it up
 * front or a visitor sees a total at payment that the site never mentioned.
 * If the tiers or the tax rate change in the booking system, change them
 * here: every travel block, note and FAQ answer reads from this file.
 *
 * Distance is driving miles from our studio in west Little Rock.
 */

export const STUDIO_AREA = "west Little Rock";

export type TravelTier = {
  minMiles: number;
  /** Inclusive upper bound; null means no upper bound. */
  maxMiles: number | null;
  fee: number;
};

export const TRAVEL_TIERS: TravelTier[] = [
  { minMiles: 0, maxMiles: 30, fee: 0 },
  { minMiles: 31, maxMiles: 50, fee: 95 },
  { minMiles: 51, maxMiles: 90, fee: 175 },
  { minMiles: 91, maxMiles: 110, fee: 220 },
  { minMiles: 111, maxMiles: null, fee: 350 },
];

/** Shoots within this many driving miles carry no travel fee. */
export const FREE_TRAVEL_MILES = TRAVEL_TIERS[0].maxMiles as number;

/** Sales tax added at checkout, on the package and the travel fee. */
export const SALES_TAX_RATE = 0.0875;

/** Travel fee in dollars for a driving distance in miles. */
export function travelFeeForMiles(miles: number): number {
  for (const tier of TRAVEL_TIERS) {
    if (tier.maxMiles === null || miles <= tier.maxMiles) return tier.fee;
  }
  return TRAVEL_TIERS[TRAVEL_TIERS.length - 1].fee;
}

export function formatDollars(amount: number): string {
  return `$${Math.round(amount).toLocaleString("en-US")}`;
}

/** "8.75 percent" */
export const SALES_TAX_LABEL = `${Number((SALES_TAX_RATE * 100).toFixed(2))} percent`;

export function tierMilesLabel(tier: TravelTier): string {
  return tier.maxMiles === null
    ? `${tier.minMiles} miles and up`
    : `${tier.minMiles} to ${tier.maxMiles} miles`;
}

function priceNumber(price: string): number {
  return Number(price.replace(/[^0-9.]/g, ""));
}

/**
 * Worked example (2026-11-30 customer case): the entry residential package
 * for a shoot about 55 miles out, in Hot Springs. Every number is computed.
 */
export const TRAVEL_EXAMPLE = (() => {
  const packagePrice = priceNumber(realEstatePricing.packages[0].price);
  const miles = 55;
  const fee = travelFeeForMiles(miles);
  const subtotal = packagePrice + fee;
  const withTax = subtotal * (1 + SALES_TAX_RATE);
  return {
    place: "Hot Springs",
    miles,
    packagePrice,
    fee,
    subtotal,
    withTax,
    /** "A $299 package about 55 miles out, in Hot Springs: $299 plus $175 travel is $474, about $515 with tax." */
    sentence: `A ${formatDollars(packagePrice)} package about ${miles} miles out, in Hot Springs: ${formatDollars(packagePrice)} plus ${formatDollars(fee)} travel is ${formatDollars(subtotal)}, about ${formatDollars(withTax)} with tax.`,
  };
})();

/** One plain sentence on what makes up the total, for FAQ answers. */
export const TOTAL_EXPLAINED = `Your total is the package, plus a travel fee for shoots more than ${FREE_TRAVEL_MILES} driving miles from our studio in ${STUDIO_AREA}, plus ${SALES_TAX_LABEL} sales tax on both.`;
