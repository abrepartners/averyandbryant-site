/**
 * Home price, net proceeds and payment math for /home-value-calculator.
 *
 * Pure functions only: no React, no DOM, no network, no "@/" imports, so the
 * unit tests in tests/home-math.test.mjs run with plain `node --test`. Every
 * number comes from what the visitor types. Nothing here is a market average,
 * an appraisal or a broker's price opinion.
 */

/**
 * Reads a typed number. Commas, dollar signs, percent signs and spaces are
 * allowed. Returns null for an empty field and NaN for anything else that is
 * not a number (letters), so the screen can say which field needs a fix.
 * `signed` allows a leading minus, for the condition adjustment.
 */
export function parseNumber(raw: string, signed = false): number | null {
  const cleaned = raw.replace(/[\s,$%]/g, "");
  if (cleaned === "") return null;
  const sign = signed && /^[-+]/.test(cleaned) ? cleaned[0] : "";
  const body = sign ? cleaned.slice(1) : cleaned;
  if (!/^\d*\.?\d+$|^\d+\.$/.test(body)) return Number.NaN;
  return sign === "-" ? -Number(body) : Number(body);
}

export type Comp = {
  price: number | null;
  sqft: number | null;
  /** Optional. Months since it sold. */
  months?: number | null;
};

export type CompResult = {
  index: number;
  price: number;
  sqft: number;
  /** Price per square foot. */
  ppsf: number;
  flags: string[];
};

export type Range = {
  lowPpsf: number;
  midPpsf: number;
  highPpsf: number;
  /** Condition adjustment in percent, applied to all three figures. */
  adjustPct: number;
  low: number;
  mid: number;
  high: number;
};

export type SellingEstimate = {
  /** Comps with a usable price and size. */
  used: CompResult[];
  /** Rows that had something typed in but could not be used. */
  skipped: { index: number; reason: string }[];
  /** Notes about the whole set, shown as gentle flags. */
  warnings: string[];
  /** Null until the home's size and at least MIN_COMPS comps are in. */
  range: Range | null;
};

export const MIN_COMPS = 3;

export function median(values: number[]): number {
  const s = [...values].sort((a, b) => a - b);
  const n = s.length;
  if (n === 0) return Number.NaN;
  return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
}

/** Rounds a dollar estimate to the nearest $1,000, the way it is shown. */
export function roundThousand(n: number): number {
  return Math.round(n / 1000) * 1000;
}

const usable = (n: number | null | undefined): n is number =>
  n != null && Number.isFinite(n) && n > 0;

/**
 * Estimated range for a home from comparable sales.
 *   price per sq ft = sold price / sq ft, for each comp
 *   low, middle, high = lowest, median and highest price per sq ft
 *   estimate = price per sq ft x your sq ft x (1 + condition adjustment)
 *   shown rounded to the nearest $1,000
 */
export function estimateFromComps(
  homeSqft: number | null,
  comps: Comp[],
  adjustPct: number,
): SellingEstimate {
  const used: CompResult[] = [];
  const skipped: SellingEstimate["skipped"] = [];

  comps.forEach((c, index) => {
    if (c.price == null && c.sqft == null) return; // an empty row
    if (!usable(c.price)) {
      skipped.push({ index, reason: "needs a sold price above zero" });
      return;
    }
    if (!usable(c.sqft)) {
      skipped.push({ index, reason: "needs square feet above zero" });
      return;
    }
    const flags: string[] = [];
    if (c.months != null && Number.isFinite(c.months) && c.months > 6) {
      flags.push("Sold more than 6 months ago");
    }
    if (usable(homeSqft) && Math.abs(c.sqft - homeSqft) / homeSqft > 0.2) {
      flags.push("More than 20% bigger or smaller than your home");
    }
    used.push({ index, price: c.price, sqft: c.sqft, ppsf: c.price / c.sqft, flags });
  });

  const warnings: string[] = [];
  if (!usable(homeSqft)) warnings.push("Enter your home's square feet.");
  if (used.length < MIN_COMPS) {
    warnings.push(
      `Add at least ${MIN_COMPS} sales with a price and square feet. You have ${used.length}.`,
    );
  }
  if (used.length === 0) return { used, skipped, warnings, range: null };

  const values = used.map((u) => u.ppsf);
  const lowPpsf = Math.min(...values);
  const highPpsf = Math.max(...values);
  const midPpsf = median(values);

  if (used.length >= MIN_COMPS) {
    for (const u of used) {
      if (Math.abs(u.ppsf - midPpsf) / midPpsf > 0.2) {
        u.flags.push("Price per sq ft is far from the others");
      }
    }
    if (highPpsf / lowPpsf > 1.3) {
      warnings.push(
        "These sales are far apart, so the range is wide. Closer matches give a tighter answer.",
      );
    }
  }

  if (used.length < MIN_COMPS || !usable(homeSqft)) {
    return { used, skipped, warnings, range: null };
  }

  const adj = Number.isFinite(adjustPct) ? adjustPct : 0;
  const factor = 1 + adj / 100;
  return {
    used,
    skipped,
    warnings,
    range: {
      lowPpsf,
      midPpsf,
      highPpsf,
      adjustPct: adj,
      low: roundThousand(lowPpsf * homeSqft * factor),
      mid: roundThousand(midPpsf * homeSqft * factor),
      high: roundThousand(highPpsf * homeSqft * factor),
    },
  };
}

export type NetInput = {
  salePrice: number;
  payoff: number;
  /** Percent of the sale price. Optional and negotiable; default 0. */
  buyerAgentPct: number;
  /** Percent of the sale price. 0 when you sell it yourself. */
  listingAgentPct: number;
  /** Percent of the sale price. An editable estimate. */
  closingPct: number;
  /** Dollars per $1,000 of price, charged on each $1,000 or part of one. */
  transferRatePerThousand: number | null;
  /** Your share of the transfer tax, in percent. */
  transferSharePct: number;
};

export type NetResult = {
  salePrice: number;
  payoff: number;
  buyerAgent: number;
  listingAgent: number;
  closing: number;
  transferTax: number;
  net: number;
};

/** Transfer tax on a price, charged per $1,000 or fractional part. */
export function transferTax(price: number, ratePerThousand: number | null): number {
  if (!ratePerThousand || price <= 0) return 0;
  return Math.ceil(price / 1000) * ratePerThousand;
}

export function netProceeds(i: NetInput): NetResult {
  const p = Math.max(0, i.salePrice || 0);
  const pct = (x: number) => (p * (Number.isFinite(x) ? x : 0)) / 100;
  const buyerAgent = pct(i.buyerAgentPct);
  const listingAgent = pct(i.listingAgentPct);
  const closing = pct(i.closingPct);
  const tax =
    (transferTax(p, i.transferRatePerThousand) *
      (Number.isFinite(i.transferSharePct) ? i.transferSharePct : 0)) /
    100;
  const payoff = Math.max(0, i.payoff || 0);
  return {
    salePrice: p,
    payoff,
    buyerAgent,
    listingAgent,
    closing,
    transferTax: tax,
    net: p - payoff - buyerAgent - listingAgent - closing - tax,
  };
}

export type PaymentInput = {
  price: number;
  downPct: number;
  ratePct: number;
  years: number;
  /** Yearly property tax as a percent of price. Editable estimate. */
  taxPct: number;
  /** Yearly homeowners insurance in dollars. Editable estimate. */
  insuranceYear: number;
  /** Yearly mortgage insurance as a percent of the loan, under 20% down. */
  pmiPct: number;
  hoaMonth: number;
};

export type PaymentResult = {
  loan: number;
  down: number;
  principalInterest: number;
  tax: number;
  insurance: number;
  pmi: number;
  hoa: number;
  total: number;
  pmiApplies: boolean;
};

/** Standard fixed-rate payment: L x r / (1 - (1 + r)^-n), r monthly. */
export function principalAndInterest(loan: number, ratePct: number, years: number): number {
  const n = Math.round(years * 12);
  if (loan <= 0 || n <= 0) return 0;
  const r = ratePct / 100 / 12;
  if (r === 0) return loan / n;
  return (loan * r) / (1 - Math.pow(1 + r, -n));
}

export function monthlyPayment(i: PaymentInput): PaymentResult {
  const price = Math.max(0, i.price || 0);
  const downPct = Math.min(100, Math.max(0, i.downPct || 0));
  const down = (price * downPct) / 100;
  const loan = price - down;
  const principalInterest = principalAndInterest(loan, i.ratePct || 0, i.years || 0);
  const tax = (price * (i.taxPct || 0)) / 100 / 12;
  const insurance = (i.insuranceYear || 0) / 12;
  const pmiApplies = loan > 0 && downPct < 20;
  const pmi = pmiApplies ? (loan * (i.pmiPct || 0)) / 100 / 12 : 0;
  const hoa = i.hoaMonth || 0;
  return {
    loan,
    down,
    principalInterest,
    tax,
    insurance,
    pmi,
    hoa,
    total: principalInterest + tax + insurance + pmi + hoa,
    pmiApplies,
  };
}

/** The 28% rule of thumb: housing at or under 28% of gross monthly income. */
export function comfortableHousing(yearlyIncome: number): number {
  return (Math.max(0, yearlyIncome || 0) / 12) * 0.28;
}
