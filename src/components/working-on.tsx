"use client";

import Link from "next/link";
import { useState } from "react";
import { CALENDARS, STUDIO_BOOKING_URL, calendarUrlFor } from "@/lib/consult";

/**
 * Home page section 3, "What are you working on?": four client jobs. The
 * property job reveals the six property verticals in place; the Vellum job
 * reveals the product page and its demo calendar; brand and content link
 * straight out. Every control is a real link or a 44px button, no hover-only
 * behavior, no horizontal scroll at phone width.
 */

type Reveal = {
  title: string;
  blurb: string;
  href: string;
  external?: boolean;
  /** That vertical's own gallery page, so a tile only ever offers its own samples. */
  samples?: string;
};

type Job = {
  id: string;
  title: string;
  blurb: string;
  href?: string;
  external?: boolean;
  cta?: string;
  reveals?: Reveal[];
  /** A small second link under the card that books directly, off-site. */
  direct?: { href: string; label: string };
};

const propertyVerticals: Reveal[] = [
  {
    title: "Home for sale",
    blurb: "Residential listings",
    href: "/real-estate",
    samples: "/gallery/real-estate",
  },
  {
    title: "Airbnb / rental",
    blurb: "Airbnb, VRBO, direct booking",
    href: "/airbnb-rentals",
    samples: "/gallery/airbnb-rentals",
  },
  {
    title: "Apartment community",
    blurb: "Multi-family and student housing",
    href: "/multi-family",
    samples: "/gallery/multi-family",
  },
  {
    title: "Lot or land",
    blurb: "Parcels, acreage, development sites",
    href: "/lot-land",
    samples: "/gallery/lot-land",
  },
  {
    title: "New construction",
    blurb: "Builders, progress, model homes",
    href: "/builders",
    samples: "/gallery/builders",
  },
  {
    title: "Commercial property",
    blurb: "Office, retail, industrial, hospitality",
    href: "/commercial",
    samples: "/gallery/commercial",
  },
];

const jobs: Job[] = [
  {
    id: "property",
    title: "Market a property",
    blurb:
      "Photos, drone, video, tours and plans for a listing, rental, community or site.",
    reveals: propertyVerticals,
  },
  {
    id: "brand",
    title: "Build my personal or team brand",
    blurb: "Headshots, brand sessions, content days and team days.",
    href: "/branding",
    cta: "See the two sessions",
    direct: { href: calendarUrlFor("headshot"), label: "Book a $95 headshot" },
  },
  {
    id: "content",
    title: "Record or create content",
    blurb: "Rent The Spot podcast studio, or have an episode produced for you.",
    href: STUDIO_BOOKING_URL,
    external: true,
    cta: "Book a room at The Spot",
  },
  {
    id: "edit",
    title: "Edit or stage my photos myself",
    blurb: "Vellum edits and stages your own listing photos.",
    reveals: [
      {
        title: "See Vellum",
        blurb: "Self-service photo editing and staging",
        href: "/vellum",
      },
      {
        title: CALENDARS.demo.label,
        blurb: "A live walkthrough of Vellum on your photos",
        href: calendarUrlFor("demo", "vellum"),
        external: true,
      },
    ],
  },
];

const cardClass =
  "group flex min-h-[44px] w-full flex-col items-start rounded-lg border p-6 text-left transition-all duration-300";

export function WorkingOn() {
  const [open, setOpen] = useState<string | null>(null);
  const openJob = jobs.find((j) => j.id === open);

  return (
    <div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {jobs.map((job) => {
          const active = open === job.id;
          const className = `${cardClass} ${
            active
              ? "border-crimson/50 bg-[rgba(17,17,17,0.9)]"
              : "border-white/10 bg-[rgba(17,17,17,0.5)] hover:border-crimson/40 hover:bg-[rgba(17,17,17,0.8)]"
          }`;
          const body = (
            <>
              <span className="text-base font-medium text-fg group-hover:text-white">
                {job.title}
              </span>
              <span className="mt-2 text-sm leading-relaxed text-fg-secondary">
                {job.blurb}
              </span>
              <span className="mt-4 text-[11px] uppercase tracking-[0.2em] text-crimson-text">
                {job.reveals
                  ? active
                    ? "Choose below"
                    : job.id === "property"
                      ? "Choose a property type"
                      : "See the options"
                  : job.cta}
              </span>
            </>
          );
          if (job.reveals) {
            return (
              <button
                key={job.id}
                type="button"
                aria-expanded={active}
                aria-controls={`working-on-${job.id}`}
                onClick={() => setOpen(active ? null : job.id)}
                className={className}
              >
                {body}
              </button>
            );
          }
          if (job.external) {
            return (
              <a
                key={job.id}
                href={job.href}
                target="_blank"
                rel="noopener noreferrer"
                className={className}
              >
                {body}
              </a>
            );
          }
          if (job.direct) {
            // Same card, plus a footer link that books without a detour. Two
            // sibling links, never one nested inside the other.
            return (
              <div
                key={job.id}
                className="flex flex-col rounded-lg border border-white/10 bg-[rgba(17,17,17,0.5)] transition-all duration-300 hover:border-crimson/40"
              >
                <Link
                  href={job.href ?? "/"}
                  className="group flex min-h-[44px] w-full flex-1 flex-col items-start p-6 text-left"
                >
                  {body}
                </Link>
                <a
                  href={job.direct.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center border-t border-white/10 px-6 text-[11px] uppercase tracking-[0.2em] text-fg-strong transition-colors hover:text-white"
                >
                  {job.direct.label}
                </a>
              </div>
            );
          }
          return (
            <Link key={job.id} href={job.href ?? "/"} className={className}>
              {body}
            </Link>
          );
        })}
      </div>

      {openJob?.reveals && (
        <div
          id={`working-on-${openJob.id}`}
          className="mt-6 rounded-lg border border-crimson/20 bg-[rgba(17,17,17,0.6)] p-6 md:p-8"
        >
          <p className="text-[10px] uppercase tracking-[0.3em] text-crimson-text">
            {openJob.title}
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {openJob.reveals.map((item) => {
              const inner = (
                <>
                  <span className="text-sm font-medium text-fg group-hover:text-white">
                    {item.title}
                  </span>
                  <span className="mt-1 text-xs text-fg-secondary">
                    {item.blurb}
                  </span>
                </>
              );
              const cls =
                "group flex min-h-[44px] flex-1 flex-col p-4 transition-colors";
              const primary = item.external ? (
                <a
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cls}
                >
                  {inner}
                </a>
              ) : (
                <Link href={item.href} className={cls}>
                  {inner}
                </Link>
              );
              return (
                <div
                  key={item.href}
                  className="flex flex-col rounded border border-white/10 transition-colors hover:border-crimson/40"
                >
                  {primary}
                  {item.samples && (
                    <Link
                      href={item.samples}
                      className="inline-flex min-h-[44px] items-center border-t border-white/10 px-4 text-[11px] uppercase tracking-[0.2em] text-fg-secondary transition-colors hover:text-white"
                    >
                      See samples
                    </Link>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
