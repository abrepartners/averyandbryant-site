"use client";

import { useState } from "react";
import type { Package } from "@/lib/pricing";
import { consultUrl, CALENDARS } from "@/lib/consult";
import { OrderLink } from "@/components/order-link";
import { displayPrice } from "@/components/pricing/package-card";
import { TravelNote } from "@/components/pricing/travel-fee";

/**
 * "Which package fits my rental?" Three questions, tappable answers, one
 * match. Names, prices and inclusions come from the packages passed in
 * (airbnbPricing.packages), never typed here. The package cards still render
 * below this guide; nothing is hidden behind it.
 */

type Sells = "inside" | "outdoor" | "destination";
type Source = "listing" | "own";
type Video = "none" | "reel" | "full";

type Question<T extends string> = {
  id: string;
  label: string;
  options: { value: T; label: string }[];
};

const Q1: Question<Sells> = {
  id: "guide-q1",
  label: "What sells your place?",
  options: [
    { value: "inside", label: "The inside" },
    { value: "outdoor", label: "Outdoor spaces or a view (pool, dock, land)" },
    {
      value: "destination",
      label: "It is a destination people plan a trip around",
    },
  ],
};

const Q2: Question<Source> = {
  id: "guide-q2",
  label: "Where do your bookings come from?",
  options: [
    { value: "listing", label: "Airbnb or Vrbo only" },
    { value: "own", label: "Also my own site or social media" },
  ],
};

const Q3: Question<Video> = {
  id: "guide-q3",
  label: "Do you want video?",
  options: [
    { value: "none", label: "No, photos first" },
    { value: "reel", label: "One short reel" },
    { value: "full", label: "Yes, a full video set" },
  ],
};

type Answers = { sells: Sells; source: Source; video: Video };

/** Deterministic, first match wins. Returns the package index and the why. */
export function matchRentalPackage(a: Answers): { index: 0 | 1 | 2; why: string } {
  if (a.video === "full") {
    return { index: 2, why: "You want a full video set, so start with the package built around video." };
  }
  if (a.sells === "destination" && a.source === "own") {
    return {
      index: 2,
      why: "Guests plan a trip around your place and you market it on your own site or social, so video earns its place.",
    };
  }
  const reasons: string[] = [];
  if (a.sells === "outdoor") reasons.push("your outdoor spaces or view sell the stay");
  if (a.sells === "destination") reasons.push("guests plan a trip around your place");
  if (a.video === "reel") reasons.push("you want one short reel");
  if (a.source === "own") reasons.push("you also market on your own site or social");
  if (reasons.length > 0) {
    const joined =
      reasons.length === 1
        ? reasons[0]
        : `${reasons.slice(0, -1).join(", ")} and ${reasons[reasons.length - 1]}`;
    return {
      index: 1,
      why: `You said ${joined}, so you need more than interior photos.`,
    };
  }
  return {
    index: 0,
    why: "The inside sells your place and your bookings come from the listing, so photos first is the right start.",
  };
}

const chipBase =
  "inline-flex min-h-[44px] items-center rounded border px-4 py-2.5 text-left text-sm transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-crimson";
const chipIdle =
  "border-white/10 bg-white/[0.02] text-fg-secondary hover:border-white/30 hover:text-fg-strong";
const chipOn = "border-crimson/70 bg-crimson/10 text-fg";

function ChipGroup<T extends string>({
  question,
  number,
  value,
  onChange,
}: {
  question: Question<T>;
  number: number;
  value: T | null;
  onChange: (v: T) => void;
}) {
  return (
    <div>
      <p
        id={question.id}
        className="text-[10px] font-medium uppercase tracking-[0.2em] text-fg-secondary"
      >
        {number}. {question.label}
      </p>
      <div
        role="group"
        aria-labelledby={question.id}
        className="mt-3 flex flex-wrap gap-2"
      >
        {question.options.map((o) => {
          const on = value === o.value;
          return (
            <button
              key={o.value}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(o.value)}
              className={`${chipBase} ${on ? chipOn : chipIdle}`}
            >
              {o.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function RentalPackageGuide({ packages }: { packages: Package[] }) {
  const [sells, setSells] = useState<Sells | null>(null);
  const [source, setSource] = useState<Source | null>(null);
  const [video, setVideo] = useState<Video | null>(null);

  const done = sells !== null && source !== null && video !== null;
  const match = done ? matchRentalPackage({ sells, source, video }) : null;
  const pkg = match ? packages[match.index] : null;

  return (
    <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr] lg:gap-12">
      <div className="min-w-0 space-y-8">
        <ChipGroup question={Q1} number={1} value={sells} onChange={setSells} />
        <ChipGroup question={Q2} number={2} value={source} onChange={setSource} />
        <ChipGroup question={Q3} number={3} value={video} onChange={setVideo} />
      </div>

      <div aria-live="polite" className="min-w-0">
        {pkg && match ? (
          <div
            data-testid="guide-result"
            className="rounded border border-crimson/30 bg-[rgba(17,17,17,0.5)] p-6 md:p-8"
          >
            <p className="text-[10px] uppercase tracking-[0.3em] text-crimson-text">
              Your match
            </p>
            <h3
              data-testid="guide-result-name"
              className="mt-3 font-display text-2xl font-medium text-fg"
            >
              {pkg.name}
            </h3>
            <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="block font-display text-4xl font-light text-crimson">
                {displayPrice(pkg)}
              </span>
              {pkg.priceBasis && (
                <span className="text-[11px] uppercase tracking-[0.2em] text-fg-secondary">
                  {pkg.priceBasis}
                </span>
              )}
            </div>
            <p className="mt-4 text-sm leading-relaxed text-fg-strong">
              {match.why}
            </p>
            {pkg.keyInclusions && (
              <ul className="mt-5 space-y-2.5">
                {pkg.keyInclusions.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-3 text-sm text-fg-strong"
                  >
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-crimson/60" />
                    <span className="min-w-0">{item}</span>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <OrderLink
                // Remount per package so the link never shows the previous match.
                key={pkg.name}
                vertical="airbnb-rentals"
                params={{ package: pkg.name }}
                className="inline-flex min-h-[44px] items-center justify-center rounded bg-crimson px-6 py-3 text-[11px] uppercase tracking-[0.2em] text-white transition-all hover:bg-crimson-dark"
              >
                Book {pkg.name}
              </OrderLink>
              <a
                href={consultUrl("airbnb-rentals")}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center justify-center rounded border border-white/15 px-6 py-3 text-[11px] uppercase tracking-[0.2em] text-fg-strong transition-colors hover:border-white/30 hover:text-white"
              >
                {CALENDARS.consult.label}
              </a>
            </div>
            <TravelNote className="mt-5" />
          </div>
        ) : (
          <div className="flex h-full min-h-[160px] items-center rounded border border-dashed border-white/10 p-6 md:p-8">
            <p className="text-sm leading-relaxed text-fg-secondary">
              Answer the three questions and your match shows here, with the
              price and what is included. Every package is also listed below.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
