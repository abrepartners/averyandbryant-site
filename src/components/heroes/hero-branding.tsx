"use client";

import Image from "next/image";
import { Eyebrow } from "@/components/eyebrow";
import { CALENDARS, calendarUrlFor } from "@/lib/consult";

const chips = [
  "Headshot Session, $95",
  "Brand Session, $299",
  "Everything else, on a call",
];

// The $95 Headshot Session books itself on the Headshot Session calendar, so
// the main button goes straight there. Everything bigger starts on the Agent
// Branding Discovery call, the same calendar the rest of /branding uses.
// /book is the listing media order form and is the wrong door for a session.
const HEADSHOT_URL = calendarUrlFor("headshot");
const DISCOVERY_URL = calendarUrlFor("branding");

export function HeroBranding() {
  return (
    <section
      aria-label="Headshots and brand sessions hero"
      className="relative overflow-hidden border-b border-white/5 bg-[#0a0a0a]"
    >
      <div className="pointer-events-none absolute -left-32 top-1/3 h-[600px] w-[600px] rounded-full bg-crimson/8 blur-[200px]" />

      <div className="relative mx-auto grid max-w-[1400px] grid-cols-1 items-center gap-12 px-6 py-24 md:grid-cols-[1fr_1fr] md:gap-16 md:px-12 md:py-32 lg:gap-20">
        {/* LEFT, typography */}
        <div className="flex flex-col justify-center">
          <Eyebrow className="w-fit">Headshots / Brand Sessions / Central Arkansas</Eyebrow>

          <h1 className="mt-10 font-display text-[clamp(40px,6.5vw,76px)] font-extralight leading-[0.98] tracking-tight text-fg">
            Your face is{" "}
            <span className="italic text-crimson-text">the brand.</span>
            <br />
            Let us make it look like it.
          </h1>

          <p className="mt-8 max-w-xl text-base leading-relaxed text-fg-strong md:text-lg">
            A $95 headshot or a $299 brand session in our Little Rock studio. Bigger shoots get planned on a free call.
          </p>

          <div className="mt-8 flex flex-wrap gap-2">
            {chips.map((chip) => (
              <span
                key={chip}
                className="rounded-full border border-white/10 bg-white/[0.02] px-3 py-1 text-xs text-fg-strong"
              >
                {chip}
              </span>
            ))}
          </div>

          <div className="mt-10 flex flex-col gap-4 sm:flex-row">
            <a
              href={HEADSHOT_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center justify-center rounded bg-crimson px-8 py-3.5 text-[11px] uppercase tracking-[0.2em] text-white transition-all hover:bg-crimson-dark hover:shadow-[0_8px_32px_rgba(196,18,48,0.25)]"
            >
              Book a $95 headshot
            </a>
            <a
              href={DISCOVERY_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center justify-center rounded border border-white/20 px-8 py-3.5 text-[11px] uppercase tracking-[0.2em] text-fg-strong transition-all hover:border-white/40 hover:text-white"
            >
              {CALENDARS.branding.label}
            </a>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-fg-secondary">
            Headshot: paid by card when you book. Full refund if you cancel at
            least 24 hours before. Photos within 3 business days.
          </p>

          <p className="mt-10 text-[10px] uppercase tracking-[0.25em] text-fg-secondary">
            Studio sessions / team blocks / on location across Central Arkansas
          </p>
        </div>

        {/* RIGHT, a real frame from a real client session */}
        <div className="relative flex justify-center">
          <div className="relative w-full max-w-[520px]">
            <div className="relative aspect-[4/3] overflow-hidden rounded-[24px] border border-white/15 bg-[#111] shadow-[0_30px_60px_rgba(0,0,0,0.55)]">
              <Image
                src="/images/branding/headshot-mauve-tee-warm-gray-backdrop.jpg"
                alt="A man with short fair hair in a heathered mauve t-shirt, arms folded and smiling broadly, against a warm gray seamless studio backdrop"
                fill
                priority
                sizes="(max-width: 768px) 100vw, 520px"
                className="object-cover"
                style={{ objectPosition: "55% center" }}
              />
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 rounded-[24px] ring-1 ring-inset ring-white/5"
              />
            </div>

            {/* Floating label. Shorter copy, centered with left-0/right-0 so it
                can use the full column width, and free to wrap instead of
                running off the screen. Measured on one line, inside the
                viewport, at 390, 360 and 320. */}
            <div className="absolute -bottom-5 left-0 right-0 z-30 mx-auto w-fit max-w-full rounded-full border border-white/15 bg-black/70 px-5 py-2 text-center backdrop-blur-md">
              <span className="text-[10px] uppercase tracking-[0.2em] text-crimson-text">
                Every face, real client work
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
