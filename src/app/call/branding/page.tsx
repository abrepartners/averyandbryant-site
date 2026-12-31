import type { Metadata } from "next";
import { CalendarEmbed } from "@/components/calendar-embed";
import { CALENDARS } from "@/lib/booking-paths";
import { destinationFor } from "@/lib/call-redirect";

const title = "Book a Free Brand Strategy Call | Avery & Bryant";
const description =
  "Plan a content day or personal brand shoot on a free 30 minute call with Thomas. For real estate agents and business owners in Central Arkansas.";
const shareImage = {
  url: "https://www.averyandbryant.com/og/call-branding.jpg",
  width: 1200,
  height: 630,
  alt: "Book a free brand strategy call with Avery & Bryant, beside a portrait from a brand session.",
};

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/call/branding" },
  openGraph: {
    title,
    description,
    url: "/call/branding",
    siteName: "Avery & Bryant",
    type: "website",
    images: [shareImage],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: [shareImage],
  },
};

export default async function BrandingCallPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(await searchParams)) {
    const first = Array.isArray(value) ? value[0] : value;
    if (first) search.set(key, first);
  }
  const calendar = CALENDARS.branding;
  const query = destinationFor("branding", search)?.searchParams.toString();

  return (
    <section className="border-b border-white/5 py-24 md:py-32">
      <div className="mx-auto max-w-[1000px] px-6 md:px-12">
        <h1 className="max-w-3xl font-display text-[clamp(40px,6.5vw,64px)] font-extralight leading-[1.05] tracking-tight text-fg">
          Book a free brand strategy call
        </h1>
        <div className="mt-6 max-w-2xl space-y-2 text-base leading-relaxed text-fg-strong md:text-lg">
          <p>
            A free {calendar.minutes} minute call with Thomas to plan your content
            day or personal brand shoot.
          </p>
          <p>
            Choose a time below. The calendar shows the phone or video details
            for your call.
          </p>
        </div>
        <div className="mt-10 overflow-hidden rounded-[24px] border border-white/15 bg-white">
          <CalendarEmbed
            calendarId={calendar.id}
            title={calendar.name}
            query={query}
          />
        </div>
        <p className="mt-6 text-sm leading-relaxed text-fg-secondary">
          Trouble with the calendar? Call{" "}
          <a
            href="tel:+15015022925"
            className="inline-flex min-h-[44px] items-center text-fg-strong underline underline-offset-4 hover:text-crimson-text focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-crimson"
          >
            (501) 502-2925
          </a>
          .
        </p>
      </div>
    </section>
  );
}
