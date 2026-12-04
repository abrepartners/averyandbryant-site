import type { Metadata } from "next";
import Link from "next/link";
import { Eyebrow } from "@/components/eyebrow";
import { PUBLISHED_GUIDES } from "@/lib/guides";

const title = "Guides for Selling Your Home Yourself | Avery & Bryant";
const description =
  "Plain answers for Arkansas homeowners selling without a listing agent: getting on the MLS, pricing with comparable sales, and more. Every fact sourced and dated.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/guides" },
  openGraph: { type: "website", title, description, url: "/guides", siteName: "Avery & Bryant" },
};

const SITE = "https://www.averyandbryant.com";

export default function GuidesIndexPage() {
  const ld = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: SITE },
      { "@type": "ListItem", position: 2, name: "Guides", item: `${SITE}/guides` },
    ],
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <section className="border-b border-white/5 py-20 md:py-28">
        <div className="mx-auto max-w-[1280px] px-6 md:px-12">
          <Eyebrow>Guides</Eyebrow>
          <h1 className="mt-6 max-w-3xl font-display text-[clamp(32px,6vw,64px)] font-extralight leading-[1.05] tracking-tight text-fg">
            Selling your home yourself?{" "}
            <span className="text-fg-secondary">Start with the real questions.</span>
          </h1>
          <p className="mt-6 max-w-xl text-base leading-relaxed text-fg-strong md:text-lg">
            Short answers first, then the steps, the costs and the sources, each
            with the date we checked it.
          </p>
        </div>
      </section>

      <section className="py-16 md:py-24">
        <div className="mx-auto grid max-w-[1280px] gap-6 px-6 md:grid-cols-2 md:px-12">
          {PUBLISHED_GUIDES.map((g) => (
            <Link
              key={g.slug}
              href={`/guides/${g.slug}`}
              className="group flex flex-col rounded-lg border border-white/10 bg-[rgba(17,17,17,0.5)] p-6 transition-all duration-300 hover:border-crimson/40 md:p-8"
            >
              <h2 className="font-display text-xl font-light leading-snug text-fg group-hover:text-white md:text-2xl">
                {g.title}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-fg-secondary">{g.description}</p>
              <p className="mt-6 text-[11px] uppercase tracking-[0.2em] text-crimson-text">
                Read the guide
              </p>
              <p className="mt-2 text-xs text-fg-secondary">Last checked {g.lastChecked}</p>
            </Link>
          ))}
        </div>
        <div className="mx-auto mt-12 flex max-w-[1280px] flex-col gap-3 px-6 sm:flex-row md:px-12">
          <Link
            href="/home-value-calculator"
            className="inline-flex min-h-[44px] items-center justify-center rounded bg-crimson px-8 py-3.5 text-[11px] uppercase tracking-[0.2em] text-white transition-all hover:bg-crimson-dark"
          >
            Run your numbers
          </Link>
          <Link
            href="/fsbo"
            className="inline-flex min-h-[44px] items-center justify-center rounded border border-white/15 px-8 py-3.5 text-[11px] uppercase tracking-[0.2em] text-fg-strong transition-colors hover:border-white/30 hover:text-white"
          >
            See what sellers get
          </Link>
          <Link
            href="/get-started"
            className="inline-flex min-h-[44px] items-center justify-center rounded border border-white/15 px-8 py-3.5 text-[11px] uppercase tracking-[0.2em] text-fg-strong transition-colors hover:border-white/30 hover:text-white"
          >
            Need help? Use the service chooser
          </Link>
        </div>
        <p className="mx-auto mt-10 max-w-[1280px] px-6 text-xs leading-relaxed text-fg-secondary md:px-12">
          General information, not legal, tax or real estate advice. Avery &amp;
          Bryant is an independent media company and is not affiliated with or
          endorsed by Zillow, Realtor.com, Facebook or Nextdoor.
        </p>
      </section>
    </>
  );
}
