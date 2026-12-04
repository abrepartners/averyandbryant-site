import Link from "next/link";
import { CALENDARS, calendarUrlFor, type CalendarService } from "@/lib/consult";

// Free Consultation calendar in GHL (published). Deep-linked with
// ?interest=<vertical> so the team sees context before the call.

type ConsultCTAProps = {
  /**
   * Short label for the vertical, e.g. "real-estate", "multi-family",
   * "studio", "branding". Prefills into the consult form.
   */
  interest: string;
  href?: string;
  /**
   * Optional headline override. Default copy adapts to a generic case.
   */
  headline?: string;
  /**
   * Optional subhead override.
   */
  subhead?: string;
  /**
   * Which calendar opens. Default is the Free Consultation; branding pages
   * pass "branding" for the Agent Branding Discovery calendar.
   */
  service?: CalendarService;
};

export function ConsultCTA({
  interest,
  href,
  headline,
  subhead,
  service = "consult",
}: ConsultCTAProps) {
  const specific = service === "consult" && ["commercial", "builders", "multi-family", "fsbo"].includes(interest);
  const cal = specific ? { minutes: 20, label: "Book a free call" } : CALENDARS[service];
  const url = href ?? calendarUrlFor(service, interest);

  return (
    <section
      aria-label="Book a free consultation"
      className="border-t border-white/5 bg-[rgba(17,17,17,0.35)] py-20 md:py-24"
    >
      <div className="mx-auto max-w-[1280px] px-6 md:px-12">
        <div className="grid items-center gap-10 rounded-lg border border-white/5 bg-[rgba(10,10,10,0.6)] p-8 md:grid-cols-[1.4fr_1fr] md:gap-12 md:p-12">
          <div>
            <div className="inline-flex items-center gap-3">
              <span aria-hidden="true" className="h-px w-8 bg-amber-300" />
              <span className="text-[10px] font-medium uppercase tracking-[0.25em] text-amber-200/90">
                {service === "consult" && !specific
                  ? "Free 30-min consult"
                  : `Free ${cal.minutes}-min call`}
              </span>
            </div>
            <h2 className="mt-5 font-display text-[clamp(24px,4vw,36px)] font-light tracking-tight text-fg">
              {headline ?? "Not sure which service fits?"}
            </h2>
            <p className="mt-4 text-base leading-relaxed text-fg-strong">
              {subhead ??
                `Book a free ${cal.minutes} minute call with our team. We'll walk through what you're trying to do, what it costs, and which package actually fits. No pressure, no pitch deck.`}
            </p>
            <ul className="mt-6 grid gap-2 text-sm text-fg-secondary sm:grid-cols-2">
              <li className="flex items-start gap-2">
                <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-crimson" />
                <span>Compare packages across verticals</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-crimson" />
                <span>Get real-time pricing for your scope</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-crimson" />
                <span>Talk studio membership vs. one-off</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-crimson" />
                <span>Walk away with a written next-step</span>
              </li>
            </ul>
          </div>

          <div className="flex flex-col gap-3 md:items-end">
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center justify-center rounded bg-crimson px-8 py-4 text-[11px] uppercase tracking-[0.2em] text-white transition-all hover:bg-crimson-dark hover:shadow-[0_8px_32px_rgba(196,18,48,0.25)]"
            >
              {cal.label}
            </a>
            <Link
              href="/pricing"
              className="text-[11px] uppercase tracking-[0.2em] text-fg-strong transition-colors hover:text-white md:text-right"
            >
              Or compare all services &rarr;
            </Link>
            <p className="text-xs text-fg-secondary md:text-right">
              {`${cal.minutes} minutes${specific ? " by phone" : " on Google Meet"}, or call (501) 502-2925 if you'd rather talk`}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
