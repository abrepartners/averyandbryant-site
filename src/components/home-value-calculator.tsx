"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import {
  MIN_COMPS,
  comfortableHousing,
  estimateFromComps,
  monthlyPayment,
  netProceeds,
  parseNumber,
} from "@/lib/home-math";
import { AR_TRANSFER_TAX_TEXT } from "@/lib/transfer-tax";
import { selectComps, type LookupPayload, type PickedComp } from "@/lib/lookup/comps";

/**
 * Home price, net proceeds and payment calculator. Runs entirely in the
 * browser: nothing typed here is sent anywhere. Every number comes from what
 * the visitor types; every prefilled default is an editable estimate and is
 * labelled as one. It is math on the sales you enter, not an appraisal and
 * not a broker's price opinion.
 */

const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});
const usd2 = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const num = (n: number) => n.toLocaleString("en-US", { maximumFractionDigits: 2 });

// Arkansas real property transfer tax: the rate is settled ($3.30 per $1,000,
// Arkansas DFA); who pays is not (see src/lib/transfer-tax.ts). So the rate
// is prefilled and the seller's share is left for the seller to enter.
const AR_TRANSFER_RATE = "3.30";

type Tab = "selling" | "buying";

/* ───────────────────────── shared inputs ───────────────────────── */

type NumFieldProps = {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  prefix?: string;
  suffix?: string;
  hint?: ReactNode;
  placeholder?: string;
  optional?: boolean;
  estimate?: boolean;
  signed?: boolean;
  compact?: boolean;
};

function NumField({
  id,
  label,
  value,
  onChange,
  prefix,
  suffix,
  hint,
  placeholder,
  optional,
  estimate,
  signed,
  compact,
}: NumFieldProps) {
  const parsed = parseNumber(value, signed);
  const bad = parsed != null && Number.isNaN(parsed);
  const hintId = `${id}-hint`;
  const errId = `${id}-err`;
  const describedBy = [hint ? hintId : null, bad ? errId : null]
    .filter(Boolean)
    .join(" ");
  return (
    <div className={compact ? "min-w-0" : "min-w-0 border-t border-white/10 py-4"}>
      <label htmlFor={id} className="flex flex-wrap items-baseline gap-x-2 text-sm text-fg-strong">
        <span>{label}</span>
        {optional && (
          <span className="text-[10px] uppercase tracking-[0.2em] text-fg-secondary">
            Optional
          </span>
        )}
        {estimate && (
          <span className="text-[10px] uppercase tracking-[0.2em] text-crimson-text">
            Estimate
          </span>
        )}
      </label>
      <div
        className={`mt-2 flex min-h-[44px] items-center gap-1 rounded border bg-[rgba(10,10,10,0.6)] px-3 transition-colors focus-within:border-crimson ${
          bad ? "border-crimson" : "border-white/15"
        }`}
      >
        {prefix && <span className="text-fg-secondary">{prefix}</span>}
        <input
          id={id}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          value={value}
          placeholder={placeholder}
          aria-invalid={bad || undefined}
          aria-describedby={describedBy || undefined}
          onChange={(e) => onChange(e.target.value)}
          className="w-full min-w-0 bg-transparent py-2 text-base tabular-nums text-fg outline-none placeholder:text-fg-faint"
        />
        {suffix && <span className="shrink-0 text-fg-secondary">{suffix}</span>}
      </div>
      {bad && (
        <p id={errId} role="alert" className="mt-1.5 text-xs text-crimson-text">
          Numbers only, please. Commas and $ are fine.
        </p>
      )}
      {hint && (
        <p id={hintId} className="mt-1.5 text-xs leading-relaxed text-fg-secondary">
          {hint}
        </p>
      )}
    </div>
  );
}

/** Parsed number, or null for empty or bad input. */
function val(raw: string, signed = false): number | null {
  const n = parseNumber(raw, signed);
  return n == null || Number.isNaN(n) ? null : n;
}

function Segmented<T extends string | number>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T | null;
  onChange: (v: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={`min-h-[44px] rounded-sm border px-3 text-xs transition-colors ${
            value === o.value
              ? "border-white/60 text-fg"
              : "border-white/10 text-fg-secondary hover:border-white/30 hover:text-fg-strong"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function Row({
  label,
  value,
  strong,
}: {
  label: ReactNode;
  value: string;
  strong?: boolean;
}) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-t border-white/5 py-2.5 text-sm">
      <dt className={strong ? "text-fg" : "text-fg-secondary"}>{label}</dt>
      <dd className={`tabular-nums ${strong ? "text-fg" : "text-fg-strong"}`}>{value}</dd>
    </div>
  );
}

function Panel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={`rounded border border-white/10 bg-[rgba(17,17,17,0.5)] p-5 md:p-8 ${className}`}
    >
      {children}
    </div>
  );
}

function Label({ children }: { children: ReactNode }) {
  return (
    <p className="text-[10px] font-medium uppercase tracking-[0.25em] text-crimson-text">
      {children}
    </p>
  );
}

/* ───────────────────────── selling ───────────────────────── */

type CompRow = { key: number; price: string; sqft: string; months: string; note: string };

type LookupState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "live"; payload: LookupPayload; cached: boolean }
  | { status: "manual"; message: string };

const longDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "America/Chicago" });
const monthYear = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "America/Chicago" });

function NearbySales({ comps, payload }: { comps: PickedComp[]; payload: LookupPayload }) {
  return (
    <div className="mt-4">
      <ul className="space-y-3" data-lookup-comps>
        {comps.map((c, i) => (
          <li key={`${c.street}-${c.saleDate}-${i}`} className="rounded border border-white/10 p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <p className="text-sm text-fg">{c.city ? `${c.street}, ${c.city}` : c.street}</p>
              <p className="text-xs text-fg-secondary">
                {`${c.distance.toFixed(1)} mi away, sold ${monthYear(c.saleDate)}`}
              </p>
            </div>
            <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-xs sm:grid-cols-4">
              <div>
                <dt className="text-fg-secondary">Sold price</dt>
                <dd className="tabular-nums text-fg">{usd.format(c.salePrice)}</dd>
              </div>
              <div>
                <dt className="text-fg-secondary">Sq ft</dt>
                <dd className="tabular-nums text-fg">{num(c.sqft ?? 0)}</dd>
              </div>
              <div>
                <dt className="text-fg-secondary">Beds and baths</dt>
                <dd className="tabular-nums text-fg">{[c.beds == null ? null : `${c.beds} bd`, c.baths == null ? null : `${c.baths} ba`].filter(Boolean).join(", ")}</dd>
              </div>
              <div>
                <dt className="text-fg-secondary">Per sq ft</dt>
                <dd className="tabular-nums text-fg">{usd2.format(c.ppsf)}</dd>
              </div>
            </dl>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs leading-relaxed text-fg-secondary" data-source-line>
        {`Source: RentCast, ${longDate(payload.fetchedAt)}. Closed sales from public property records; street names only.`}
        {payload.totalCount != null && payload.totalCount > 500
          ? " This area had more sales than one lookup returns, so some may be missing."
          : ""}
      </p>
    </div>
  );
}

const CONDITIONS = [
  { value: "-5", label: "Needs work" },
  { value: "0", label: "About the same" },
  { value: "5", label: "More updated" },
];

function SellingTab() {
  const [homeSqft, setHomeSqft] = useState("");
  const [beds, setBeds] = useState("");
  const [baths, setBaths] = useState("");
  const [yearBuilt, setYearBuilt] = useState("");
  const [factsOpen, setFactsOpen] = useState(true);
  const touched = useRef(new Set<string>());
  const resultsRef = useRef<HTMLDivElement>(null);
  const [adjust, setAdjust] = useState("0");
  const nextKey = useRef(3);
  const [rows, setRows] = useState<CompRow[]>(
    [0, 1, 2].map((key) => ({ key, price: "", sqft: "", months: "", note: "" })),
  );

  const [salePrice, setSalePrice] = useState<string | null>(null);
  const [payoff, setPayoff] = useState("");
  const [buyerPct, setBuyerPct] = useState("0");
  const [listingPct, setListingPct] = useState("0");
  const [closingPct, setClosingPct] = useState("");
  const [taxRate, setTaxRate] = useState(AR_TRANSFER_RATE);
  const [taxShare, setTaxShare] = useState("");
  const [comparePct, setComparePct] = useState("");

  const [address, setAddress] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [lookup, setLookup] = useState<LookupState>({ status: "idle" });

  const home = val(homeSqft);
  const adj = val(adjust, true) ?? 0;

  // Comps from a lookup are filtered here, in the browser, from the one
  // cached result: correcting size, beds or baths costs no request.
  const payload = lookup.status === "live" ? lookup.payload : null;
  const selection = payload
    ? selectComps(payload, { sqft: home, beds: val(beds), baths: val(baths) })
    : null;
  const usingLookup = selection != null && selection.comps.length >= MIN_COMPS;

  const result = estimateFromComps(
    home,
    usingLookup
      ? selection.comps.map((c) => ({ price: c.salePrice, sqft: c.sqft, months: c.monthsAgo }))
      : rows.map((r) => ({ price: val(r.price), sqft: val(r.sqft), months: val(r.months) })),
    adj,
  );

  async function findSales() {
    setLookup({ status: "loading" });
    try {
      const res = await fetch("/api/home-lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ address, website: honeypot }),
      });
      const data = await res.json();
      if (data?.mode === "live" && data.payload) {
        setLookup({ status: "live", payload: data.payload, cached: Boolean(data.cached) });
        const subj = (data.payload as LookupPayload).subjectFacts;
        if (subj) {
          if (!touched.current.has("sqft") && subj.squareFootage != null) setHomeSqft(num(subj.squareFootage));
          if (!touched.current.has("beds") && subj.bedrooms != null) setBeds(String(subj.bedrooms));
          if (!touched.current.has("baths") && subj.bathrooms != null) setBaths(String(subj.bathrooms));
          if (!touched.current.has("year") && subj.yearBuilt != null) setYearBuilt(String(subj.yearBuilt));
          setFactsOpen(!subj.squareFootage);
        }
      } else {
        setLookup({
          status: "manual",
          message: data?.message ?? "Address lookup is not available right now. Enter recent sales below.",
        });
      }
    } catch {
      setLookup({ status: "manual", message: "Address lookup is not available right now. Enter recent sales below." });
    }
  }
  const range = result.range;
  // Hold the gentle flags until the visitor has typed something.
  const started = home != null || result.used.length > 0 || result.skipped.length > 0;

  const update = (key: number, field: keyof Omit<CompRow, "key">, v: string) =>
    setRows((rs) => rs.map((r) => (r.key === key ? { ...r, [field]: v } : r)));

  // Sale price follows the middle figure until the visitor types their own.
  const saleText = salePrice ?? (range ? range.mid.toLocaleString("en-US") : "");
  const sale = val(saleText);
  const netInput = {
    salePrice: sale ?? 0,
    payoff: val(payoff) ?? 0,
    buyerAgentPct: val(buyerPct) ?? 0,
    listingAgentPct: val(listingPct) ?? 0,
    closingPct: val(closingPct) ?? 0,
    transferRatePerThousand: val(taxRate),
    transferSharePct: val(taxShare) ?? 0,
  };
  const net = netProceeds(netInput);
  const compare = val(comparePct);
  const withAgent =
    compare != null ? netProceeds({ ...netInput, listingAgentPct: compare }) : null;

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-14">
      {/* inputs */}
      <div className="min-w-0">
        <Label>Step 1: your home</Label>
        <form
          className="relative mt-3 border-t border-white/10 py-4"
          onSubmit={(e) => {
            e.preventDefault();
            findSales();
          }}
        >
          <label htmlFor="home-address" className="text-sm text-fg-strong">
            Home address
          </label>
          <div className="mt-2 flex flex-col gap-2 sm:flex-row">
            <input
              id="home-address"
              type="text"
              autoComplete="street-address"
              value={address}
              maxLength={160}
              placeholder="123 Main St, Little Rock, AR 72205"
              aria-describedby="lookup-privacy"
              onChange={(e) => setAddress(e.target.value)}
              className="min-h-[44px] w-full min-w-0 rounded border border-white/15 bg-[rgba(10,10,10,0.6)] px-3 py-2 text-base text-fg outline-none transition-colors placeholder:text-fg-faint focus:border-crimson"
            />
            <button
              type="submit"
              disabled={lookup.status === "loading" || address.trim().length < 8}
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded bg-crimson px-6 text-[11px] uppercase tracking-[0.2em] text-white transition-all hover:bg-crimson-dark disabled:cursor-not-allowed disabled:opacity-50"
            >
              {lookup.status === "loading" ? "Looking up" : "Find nearby sales"}
            </button>
          </div>
          {/* Honeypot: people never see or fill this. */}
          <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
            <label>
              Website
              <input
                type="text"
                name="website"
                tabIndex={-1}
                autoComplete="off"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
              />
            </label>
          </div>
          <p className="mt-2 text-xs text-amber-200">Arkansas addresses only</p>
          <p id="lookup-privacy" className="mt-2 text-xs leading-relaxed text-fg-secondary">
            The address is sent to our data providers
            (the U.S. Census Bureau&apos;s address finder and RentCast) to find
            nearby sales. We keep the result for 30 days so a repeat lookup
            costs nothing. Enter your square feet, beds and baths for an accurate range.
          </p>
          {lookup.status === "manual" && (
            <p role="status" className="mt-3 rounded border border-white/10 p-3 text-sm text-fg-strong" data-lookup-message>
              {lookup.message}
            </p>
          )}
        </form>
        {lookup.status !== "idle" && lookup.status !== "loading" && (
          <button type="button" onClick={() => resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })} className="mb-4 min-h-[44px] text-sm text-crimson-text underline md:hidden">Scroll down to see your results</button>
        )}
        {!factsOpen && home && (
          <div className="flex flex-wrap items-center gap-3 border-t border-white/10 py-4 text-sm text-fg-strong">
            <p>{`From the county record: ${num(home)} sq ft${beds ? `, ${beds} bed` : ""}${baths ? `, ${baths} bath` : ""}${yearBuilt ? `, built ${yearBuilt}` : ""}.`}</p>
            <button type="button" onClick={() => setFactsOpen(true)} className="min-h-[44px] min-w-[44px] text-crimson-text underline">Edit</button>
          </div>
        )}
        <div hidden={!factsOpen && Boolean(home)}>
        <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
          <NumField
            id="home-sqft"
            label="Square feet"
            value={homeSqft}
            onChange={(v) => { touched.current.add("sqft"); setHomeSqft(v); }}
            placeholder="e.g. 2,000"
            hint="Heated living area."
          />
          <NumField id="home-beds" label="Beds" optional value={beds} onChange={(v) => { touched.current.add("beds"); setBeds(v); }} />
          <NumField id="home-baths" label="Baths" optional value={baths} onChange={(v) => { touched.current.add("baths"); setBaths(v); }} />
          <NumField id="home-year" label="Year built" optional value={yearBuilt} onChange={(v) => { touched.current.add("year"); setYearBuilt(v); }} hint="For reference only." />
        </div>
        </div>
        <div className="border-t border-white/10 py-4">
          <p id="condition-label" className="text-sm text-fg-strong">
            Condition compared with the sales below
          </p>
          <div className="mt-3 flex flex-wrap items-end gap-3">
            <Segmented
              label="Condition compared with the sales"
              options={CONDITIONS}
              value={CONDITIONS.some((c) => c.value === adjust) ? adjust : null}
              onChange={setAdjust}
            />
            <div className="w-[120px]">
              <NumField
                id="condition-pct"
                label="Adjustment"
                suffix="%"
                signed
                compact
                value={adjust}
                onChange={setAdjust}
              />
            </div>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-fg-secondary">
            A small nudge you control. The buttons set 5% down, none, or 5% up;
            type any other number if you see it differently.
          </p>
        </div>

        <div className="mt-8">
          <Label>Step 2: recent sales near you</Label>
          {payload && selection && (
            <div className="mt-3" data-lookup-result>
              <p role="status" className="text-sm leading-relaxed text-fg-strong" data-tier-message>
                {selection.message}
              </p>
              {!home && (
                <p className="mt-3 text-sm text-fg-strong">Enter your square feet, beds and baths for an accurate range.</p>
              )}
              {selection.comps.length > 0 && <NearbySales comps={selection.comps} payload={payload} />}
              {usingLookup && (
                <button
                  type="button"
                  onClick={() => setLookup({ status: "idle" })}
                  className="mt-4 inline-flex min-h-[44px] items-center rounded border border-white/15 px-5 text-[11px] uppercase tracking-[0.2em] text-fg-strong transition-colors hover:border-white/30 hover:text-white"
                >
                  Enter sales by hand instead
                </button>
              )}
            </div>
          )}
          {!usingLookup && (
          <>
          <div className="mt-3 rounded border border-white/5 bg-[rgba(10,10,10,0.5)] p-4 text-xs leading-relaxed text-fg-secondary md:p-5">
            <p className="text-sm text-fg-strong">Which sales to pick: our rule of thumb</p>
            <ul className="mt-2 list-disc space-y-1 pl-4">
              <li>Sold, not listed: use the closed price, never an asking price.</li>
              <li>Sold in the last 3 to 6 months.</li>
              <li>Within about a mile.</li>
              <li>Within about 20% of your square feet.</li>
              <li>Similar bedrooms and bathrooms.</li>
            </ul>
            <p className="mt-3">
              Fewer than three? Widen the distance or the time window one step
              at a time, and note that you did. Where to look: the
              &ldquo;recently sold&rdquo; filter on the public home search
              sites, or your county assessor&apos;s records. Enter {MIN_COMPS} to
              6 sales. This is our rule of thumb, not an appraisal standard.
            </p>
          </div>

          <div className="mt-4 space-y-4">
            {rows.map((r, i) => {
              const used = result.used.find((u) => u.index === i);
              const skipped = result.skipped.find((s) => s.index === i);
              return (
                <fieldset
                  key={r.key}
                  className="rounded border border-white/10 p-4 md:p-5"
                >
                  <legend className="px-1 text-xs uppercase tracking-[0.2em] text-fg-strong">
                    Sale {i + 1}
                  </legend>
                  <div className="grid grid-cols-2 items-end gap-x-4 gap-y-3 sm:grid-cols-4">
                    <div className="col-span-2 sm:col-span-1">
                      <NumField
                        id={`comp-${r.key}-price`}
                        label="Sold price"
                        prefix="$"
                        compact
                        value={r.price}
                        onChange={(v) => update(r.key, "price", v)}
                      />
                    </div>
                    <NumField
                      id={`comp-${r.key}-sqft`}
                      label="Sq ft"
                      compact
                      value={r.sqft}
                      onChange={(v) => update(r.key, "sqft", v)}
                    />
                    <NumField
                      id={`comp-${r.key}-months`}
                      label="Months ago"
                      optional
                      compact
                      value={r.months}
                      onChange={(v) => update(r.key, "months", v)}
                    />
                    <div className="col-span-2 min-w-0 sm:col-span-1">
                      <label
                        htmlFor={`comp-${r.key}-note`}
                        className="flex items-baseline gap-2 text-sm text-fg-strong"
                      >
                        Note
                        <span className="text-[10px] uppercase tracking-[0.2em] text-fg-secondary">
                          Optional
                        </span>
                      </label>
                      <input
                        id={`comp-${r.key}-note`}
                        type="text"
                        autoComplete="off"
                        value={r.note}
                        placeholder="e.g. new roof"
                        onChange={(e) => update(r.key, "note", e.target.value)}
                        className="mt-2 min-h-[44px] w-full min-w-0 rounded border border-white/15 bg-[rgba(10,10,10,0.6)] px-3 py-2 text-base text-fg outline-none transition-colors placeholder:text-fg-faint focus:border-crimson"
                      />
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <p className="text-fg-secondary" aria-live="polite">
                      {used ? (
                        <>
                          <span className="tabular-nums text-fg">
                            {usd2.format(used.ppsf)}
                          </span>{" "}
                          per sq ft
                          {used.flags.map((f) => (
                            <span key={f} className="ml-2 text-crimson-text">
                              {f}.
                            </span>
                          ))}
                        </>
                      ) : skipped ? (
                        <span className="text-crimson-text">
                          {`Not counted yet: ${skipped.reason}.`}
                        </span>
                      ) : (
                        "Waiting for a price and square feet."
                      )}
                    </p>
                    {rows.length > MIN_COMPS && (
                      <button
                        type="button"
                        onClick={() => setRows((rs) => rs.filter((x) => x.key !== r.key))}
                        className="min-h-[44px] px-2 text-[11px] uppercase tracking-[0.2em] text-fg-secondary hover:text-fg"
                        aria-label={`Remove sale ${i + 1}`}
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </fieldset>
              );
            })}
          </div>
          {rows.length < 6 && (
            <button
              type="button"
              onClick={() =>
                setRows((rs) => [
                  ...rs,
                  { key: nextKey.current++, price: "", sqft: "", months: "", note: "" },
                ])
              }
              className="mt-4 inline-flex min-h-[44px] items-center rounded border border-white/15 px-5 text-[11px] uppercase tracking-[0.2em] text-fg-strong transition-colors hover:border-white/30 hover:text-white"
            >
              + Add a sale
            </button>
          )}
          </>
          )}
        </div>
      </div>

      {/* result */}
      <div ref={resultsRef} className="min-w-0 scroll-mt-24 lg:sticky lg:top-28 lg:self-start">
        <Panel>
          <Label>Estimated range for your home</Label>
          <div aria-live="polite">
            {range ? (
              <>
                <p className="mt-3 font-display text-[clamp(40px,11vw,64px)] font-extralight leading-none tracking-[-0.03em] text-crimson tabular-nums">
                  {usd.format(range.mid)}
                </p>
                <p className="mt-2 text-sm text-fg-strong">
                  Middle figure. Range{" "}
                  <span className="tabular-nums text-fg">{usd.format(range.low)}</span> to{" "}
                  <span className="tabular-nums text-fg">{usd.format(range.high)}</span>.
                </p>
                <dl className="mt-6">
                  <Row label="Low price per sq ft" value={usd2.format(range.lowPpsf)} />
                  <Row label="Middle price per sq ft" value={usd2.format(range.midPpsf)} />
                  <Row label="High price per sq ft" value={usd2.format(range.highPpsf)} />
                </dl>
                <p className="mt-5 text-xs leading-relaxed text-fg-secondary">
                  {`How we got it: each sale price divided by its square feet gives a price per square foot. We took the lowest, the middle (median) and the highest of ${usingLookup ? "the" : "your"} ${result.used.length} ${usingLookup ? "nearby sales" : "sales"}, multiplied each by your ${num(home ?? 0)} sq ft, and applied your ${num(range.adjustPct)}% condition adjustment. Rounded to the nearest $1,000.`}
                </p>
                {usingLookup && payload && (
                  <p className="mt-2 text-xs text-fg-secondary" data-source-line>
                    {`Source: RentCast, ${longDate(payload.fetchedAt)}.`}
                  </p>
                )}
              </>
            ) : (
              <p className="mt-3 text-sm leading-relaxed text-fg-strong">
                {!home ? "Enter your square feet, beds and baths for an accurate range." : `Your range shows here once at least ${MIN_COMPS} sales are in.`}
              </p>
            )}
            {home && started && result.warnings.length > 0 && (
              <ul className="mt-4 space-y-1.5 text-xs leading-relaxed text-crimson-text">
                {result.warnings.map((w) => (
                  <li key={w}>{w}</li>
                ))}
              </ul>
            )}
          </div>
          {home && payload?.estimate && (
            <div className="mt-5 border-t border-white/10 pt-4" data-rentcast-estimate>
              <p className="text-[10px] font-medium uppercase tracking-[0.25em] text-fg-secondary">
                RentCast&apos;s own estimate
              </p>
              <p className="mt-2 font-display text-2xl font-light tabular-nums text-fg">
                {usd.format(payload.estimate.price)}
              </p>
              <p className="mt-1 text-sm text-fg-strong">
                {`Range ${usd.format(payload.estimate.low)} to ${usd.format(payload.estimate.high)}.`}
              </p>
              <p className="mt-2 text-xs leading-relaxed text-fg-secondary" data-source-line>
                {`Source: RentCast, ${longDate(payload.fetchedAt)}. RentCast works this out from homes listed for sale nearby, not only closed sales.`}
              </p>
            </div>
          )}
          <p className="mt-5 border-t border-white/10 pt-4 text-xs leading-relaxed text-fg-secondary">
            This is math on the sales shown. This is not an appraisal or a
            broker&apos;s price opinion.
          </p>
        </Panel>
      </div>

      {/* net proceeds */}
      <div className="min-w-0 lg:col-span-2">
        <div className="border-t border-white/10 pt-10">
          <Label>Step 3: what you would walk away with</Label>
          <h3 className="mt-3 font-display text-[clamp(24px,4vw,36px)] font-light tracking-tight text-fg">
            Net proceeds
          </h3>
        </div>
        <div className="mt-6 grid gap-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-14">
          <div className="min-w-0">
            <div className="grid grid-cols-1 gap-x-6 sm:grid-cols-2">
              <NumField
                id="net-price"
                label="Sale price"
                prefix="$"
                value={saleText}
                onChange={setSalePrice}
                hint={
                  salePrice == null
                    ? "Filled in from your middle figure. Type your own if you like."
                    : undefined
                }
              />
              <NumField
                id="net-payoff"
                label="Mortgage payoff"
                optional
                prefix="$"
                value={payoff}
                onChange={setPayoff}
                placeholder="0"
                hint="Your lender's payoff amount, not just the balance on your statement."
              />
              <NumField
                id="net-buyer-agent"
                label="Buyer's agent"
                suffix="%"
                optional
                value={buyerPct}
                onChange={setBuyerPct}
                hint="Optional and negotiable. Only if you agree to pay toward the buyer's agent."
              />
              <NumField
                id="net-listing-agent"
                label="Listing agent"
                suffix="%"
                value={listingPct}
                onChange={setListingPct}
                hint="Leave at 0 if you are selling it yourself."
              />
              <NumField
                id="net-closing"
                label="Closing costs"
                optional
                suffix="% of price"
                estimate
                value={closingPct}
                onChange={setClosingPct}
                hint="A rough placeholder. Ask your title company for a real figure."
              />
              <div className="grid grid-cols-2 gap-x-4">
                <NumField
                  id="net-transfer-rate"
                  label="Transfer tax"
                  prefix="$"
                  suffix="/ $1,000"
                  value={taxRate}
                  onChange={setTaxRate}
                />
                <NumField
                  id="net-transfer-share"
                  label="Your share"
                  optional
                  suffix="%"
                  value={taxShare}
                  onChange={setTaxShare}
                  placeholder="Enter"
                />
                <p className="col-span-2 -mt-2 pb-4 text-xs leading-relaxed text-fg-secondary">
                  {AR_TRANSFER_TAX_TEXT}
                </p>
                <p className="col-span-2 pb-4 text-xs leading-relaxed text-fg-secondary">Example: Arkansas charges $3.30 per $1,000 of the sale price. On a $336,000 sale that is about $1,109 in total.</p>
              </div>
            </div>
          </div>

          <div className="min-w-0 space-y-4">
            <Panel>
              <Label>You would walk away with</Label>
              <p
                className="mt-3 font-display text-[clamp(40px,11vw,64px)] font-extralight leading-none tracking-[-0.03em] text-crimson tabular-nums"
                aria-live="polite"
              >
                {sale ? usd.format(net.net) : "$0"}
              </p>
              <dl className="mt-6">
                <Row label="Sale price" value={usd.format(net.salePrice)} />
                <Row label="Mortgage payoff" value={`- ${usd.format(net.payoff)}`} />
                <Row label="Buyer's agent" value={`- ${usd.format(net.buyerAgent)}`} />
                <Row label="Listing agent" value={`- ${usd.format(net.listingAgent)}`} />
                <Row label="Closing costs (estimate)" value={`- ${usd.format(net.closing)}`} />
                <Row
                  label={
                    val(taxShare) == null
                      ? "Transfer tax (enter your share)"
                      : "Transfer tax, your share"
                  }
                  value={`- ${usd2.format(net.transferTax)}`}
                />
                <Row label="Before any other costs" value={usd.format(net.net)} strong />
              </dl>
              <p className="mt-4 text-xs leading-relaxed text-fg-secondary">
                Before prorated property taxes, repairs or anything else your
                contract adds.
              </p>
            </Panel>
            <Panel className="border-white/5">
              <p className="text-sm text-fg-strong">Compare: what if you listed with an agent?</p>
              <p className="mt-2 text-xs text-fg-secondary">This comparison does not change your numbers above.</p>
              <div className="mt-2 max-w-[200px]">
                <NumField
                  id="net-compare"
                  label="Agent commission to compare"
                  suffix="%"
                  compact
                  value={comparePct}
                  onChange={setComparePct}
                  placeholder="Type a %"
                />
              </div>
              <p className="mt-3 text-sm leading-relaxed text-fg-secondary" aria-live="polite">
                {withAgent && sale
                  ? `With a ${num(compare ?? 0)}% listing agent you would walk away with ${usd.format(withAgent.net)}, which is ${usd.format(net.net - withAgent.net)} ${net.net >= withAgent.net ? "less" : "more"} than the figure above.`
                  : "Commissions are negotiable. Type the percentage you were quoted to see the difference."}
              </p>
            </Panel>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ───────────────────────── buying ───────────────────────── */

function BuyingTab() {
  const [price, setPrice] = useState("");
  const [downPct, setDownPct] = useState("");
  const [rate, setRate] = useState("");
  const [years, setYears] = useState("30");
  const [taxPct, setTaxPct] = useState("1");
  const [insurance, setInsurance] = useState("1,800");
  const [pmiPct, setPmiPct] = useState("0.5");
  const [hoa, setHoa] = useState("");
  const [income, setIncome] = useState("");

  const p = monthlyPayment({
    price: val(price) ?? 0,
    downPct: val(downPct) ?? 0,
    ratePct: val(rate) ?? 0,
    years: val(years) ?? 0,
    taxPct: val(taxPct) ?? 0,
    insuranceYear: val(insurance) ?? 0,
    pmiPct: val(pmiPct) ?? 0,
    hoaMonth: val(hoa) ?? 0,
  });
  const ready = (val(price) ?? 0) > 0 && val(rate) != null && (val(years) ?? 0) > 0;
  const inc = val(income);
  const line = inc ? comfortableHousing(inc) : null;

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-14">
      <div className="min-w-0">
        <Label>The loan</Label>
        <div className="mt-3 grid grid-cols-1 gap-x-6 sm:grid-cols-2">
          <NumField id="buy-price" label="Home price" prefix="$" value={price} onChange={setPrice} placeholder="e.g. 250,000" />
          <NumField
            id="buy-down"
            label="Down payment"
            suffix="%"
            value={downPct}
            onChange={setDownPct}
            placeholder="e.g. 5"
            hint={
              val(price) && val(downPct) != null
                ? `That is ${usd.format(p.down)} down.`
                : undefined
            }
          />
          <NumField
            id="buy-rate"
            label="Interest rate"
            suffix="%"
            value={rate}
            onChange={setRate}
            placeholder="Your quoted rate"
            hint="Use the rate a lender quoted you."
          />
          <div className="border-t border-white/10 py-4">
            <NumField id="buy-years" label="Term" suffix="years" compact value={years} onChange={setYears} />
            <div className="mt-2">
              <Segmented
                label="Loan term"
                options={[
                  { value: "15", label: "15 years" },
                  { value: "20", label: "20 years" },
                  { value: "30", label: "30 years" },
                ]}
                value={years}
                onChange={setYears}
              />
            </div>
          </div>
        </div>

        <div className="mt-6">
          <Label>The rest of the monthly cost</Label>
          <div className="mt-3 grid grid-cols-1 gap-x-6 sm:grid-cols-2">
            <NumField
              id="buy-tax"
              label="Property tax per year"
              suffix="% of price"
              estimate
              value={taxPct}
              onChange={setTaxPct}
              hint="A placeholder. The county assessor or the listing shows the real tax bill."
            />
            <NumField
              id="buy-insurance"
              label="Home insurance per year"
              prefix="$"
              estimate
              value={insurance}
              onChange={setInsurance}
              hint="A placeholder. Get a quote for the home you want."
            />
            <NumField
              id="buy-pmi"
              label="Mortgage insurance per year"
              suffix="% of loan"
              estimate
              value={pmiPct}
              onChange={setPmiPct}
              hint="Usually charged under 20% down. Your lender sets the real rate."
            />
            <NumField id="buy-hoa" label="HOA per month" prefix="$" optional value={hoa} onChange={setHoa} />
          </div>
        </div>

        <div className="mt-6">
          <Label>Comfort check</Label>
          <div className="mt-3 max-w-sm">
            <NumField
              id="buy-income"
              label="Household income per year, before taxes"
              prefix="$"
              optional
              value={income}
              onChange={setIncome}
            />
          </div>
        </div>
      </div>

      <div className="min-w-0 lg:sticky lg:top-28 lg:self-start">
        <Panel>
          <Label>Estimated monthly payment</Label>
          <div aria-live="polite">
            <p className="mt-3 font-display text-[clamp(40px,11vw,64px)] font-extralight leading-none tracking-[-0.03em] text-crimson tabular-nums">
              {ready ? usd.format(p.total) : "$0"}
            </p>
            {!ready && (
              <p className="mt-3 text-sm text-fg-strong">
                Enter a price, an interest rate and a term.
              </p>
            )}
            <dl className="mt-6">
              <Row label="Principal and interest" value={usd2.format(ready ? p.principalInterest : 0)} />
              <Row label="Property tax (estimate)" value={usd2.format(ready ? p.tax : 0)} />
              <Row label="Home insurance (estimate)" value={usd2.format(ready ? p.insurance : 0)} />
              <Row
                label={p.pmiApplies ? "Mortgage insurance (estimate)" : "Mortgage insurance (none at 20% down)"}
                value={usd2.format(ready ? p.pmi : 0)}
              />
              <Row label="HOA" value={usd2.format(ready ? p.hoa : 0)} />
              <Row label="Total per month" value={usd2.format(ready ? p.total : 0)} strong />
            </dl>
            {ready && (
              <p className="mt-4 text-xs leading-relaxed text-fg-secondary">
                {`Loan of ${usd.format(p.loan)} over ${num(val(years) ?? 0)} years at ${num(val(rate) ?? 0)}%.`}
              </p>
            )}
            {line != null && ready && (
              <p className="mt-4 border-t border-white/10 pt-4 text-sm leading-relaxed text-fg-strong">
                {`Rule of thumb: keep housing at or under 28% of gross monthly income. For you that is about ${usd.format(line)} a month. This payment is ${usd.format(Math.abs(line - p.total))} ${p.total <= line ? "under" : "over"} that line.`}
              </p>
            )}
          </div>
          <p className="mt-5 border-t border-white/10 pt-4 text-xs leading-relaxed text-fg-secondary">
            An estimate, not a loan offer. Your lender&apos;s figures win.
          </p>
        </Panel>
      </div>
    </div>
  );
}

/* ───────────────────────── tabs ───────────────────────── */

const TABS: { id: Tab; label: string }[] = [
  { id: "selling", label: "Selling" },
  { id: "buying", label: "Buying" },
];

export function HomeValueCalculator() {
  const [tab, setTab] = useState<Tab>("selling");
  const base = useId();
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  // /home-value-calculator#buying opens the buyer tab.
  useEffect(() => {
    const read = () => {
      if (window.location.hash === "#buying") setTab("buying");
      if (window.location.hash === "#selling") setTab("selling");
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);

  const onKey = (e: React.KeyboardEvent, i: number) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const next = (i + (e.key === "ArrowRight" ? 1 : TABS.length - 1)) % TABS.length;
    setTab(TABS[next].id);
    tabRefs.current[next]?.focus();
  };

  return (
    <div>
      <div
        role="tablist"
        aria-label="Calculator"
        className="flex gap-1 border-b border-white/10"
      >
        {TABS.map((t, i) => (
          <button
            key={t.id}
            ref={(el) => {
              tabRefs.current[i] = el;
            }}
            id={`${base}-tab-${t.id}`}
            role="tab"
            type="button"
            aria-selected={tab === t.id}
            aria-controls={`${base}-panel-${t.id}`}
            tabIndex={tab === t.id ? 0 : -1}
            onClick={() => setTab(t.id)}
            onKeyDown={(e) => onKey(e, i)}
            className={`-mb-px min-h-[48px] border-b-2 px-5 text-[11px] uppercase tracking-[0.25em] transition-colors ${
              tab === t.id
                ? "border-crimson text-fg"
                : "border-transparent text-fg-secondary hover:text-fg-strong"
            }`}
          >
            {t.label}
            <span className="sr-only">
              {t.id === "selling" ? ", price and net proceeds" : ", monthly payment"}
            </span>
          </button>
        ))}
      </div>
      <p className="mt-4 text-xs text-fg-secondary">
        Your numbers stay in your browser. Only an address you choose to look
        up is sent to our data providers.
      </p>
      {TABS.map((t) => (
        <div
          key={t.id}
          id={`${base}-panel-${t.id}`}
          role="tabpanel"
          aria-labelledby={`${base}-tab-${t.id}`}
          hidden={tab !== t.id}
          className="pt-8"
        >
          {t.id === "selling" ? <SellingTab /> : <BuyingTab />}
        </div>
      ))}
    </div>
  );
}
