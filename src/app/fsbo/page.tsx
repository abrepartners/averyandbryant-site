import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Eyebrow } from "@/components/eyebrow";
import { FaqSection } from "@/components/faq-section";
import { BeforeAfter } from "@/components/before-after";
import { realEstatePricing } from "@/lib/pricing";
import { SERVICE_CALLS } from "@/lib/service-calls";
import { callPath } from "@/lib/booking-paths";

// For sale by owner. Every claim on this page comes from Thomas (2026-12-01)
// or is already on the site. Prices read from realEstatePricing, which mirrors
// the live order system; nothing here is typed in by hand. Do not add: delivery
// under 5 hours, Zillow perks or free advertising, or inquiries by text (all
// unconfirmed).

const title = "For Sale By Owner Photos and Floor Plans | Avery & Bryant";
const description =
  "Selling your home yourself in Central Arkansas? Listing photos back within 24 hours, a measured floor plan, and full rights to use them on any listing site. Free home value calculator included.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/fsbo" },
  openGraph: {
    type: "website",
    title,
    description,
    url: "/fsbo",
    siteName: "Avery & Bryant",
    images: ["/images/real-estate/little-rock-twilight-exterior.jpg"],
  },
};

// Owner's figure, 2026-12-01
const GOOGLE_REVIEW_COUNT = 134;

const ORDER_HREF = "/book/home";
const CALL_HREF = callPath("fsbo");

const btnPrimary =
  "inline-flex min-h-[44px] items-center justify-center rounded bg-crimson px-8 py-3.5 text-[11px] uppercase tracking-[0.2em] text-white transition-all hover:bg-crimson-dark hover:shadow-[0_8px_32px_rgba(196,18,48,0.25)]";
const btnConsult =
  "inline-flex min-h-[44px] items-center justify-center rounded border border-amber-400/30 px-8 py-3.5 text-[11px] uppercase tracking-[0.2em] text-amber-200/90 transition-all hover:border-amber-400/60 hover:text-white";

const photoFacts = [
  "Priced by the number of photos delivered. A 40 photo shoot usually comes back with a few more than 40.",
  "Back within 24 hours.",
  "Two sizes of every photo: MLS size and full resolution.",
];

const ownershipFacts = [
  "Full rights to use your photos and floor plan on any listing site.",
  "Hire an agent later? Send them your delivery link.",
  "More than 400 Central Arkansas agents already work with us.",
];

const floorPlanVersions = [
  { file: "clean", caption: "Clean", alt: "2D floor plan of a single story home without labels or dimensions, drawn by Avery & Bryant" },
  { file: "dimensions", caption: "With dimensions", alt: "2D floor plan of a single story home with room dimensions, drawn by Avery & Bryant" },
  { file: "dimensions-room-names", caption: "Dimensions and room names", alt: "2D floor plan of a single story home with room dimensions and room names, drawn by Avery & Bryant" },
];

const extras = [
  {
    title: "A 3D walkthrough tour",
    body: "The upgrade. Buyers can walk through your home online, room by room.",
  },
  {
    title: "Your own property web page",
    body: "Your listing gets its own page with an inquiry form.",
  },
  {
    title: "A walkthrough call after delivery",
    body: "We show you how to post your photos and links on the home sites and on social media.",
  },
];

const cleanupPair = [
  {
    label: "Cleanup",
    before: "/images/showcase-cleanup-before.jpg",
    after: "/images/showcase-cleanup-after.jpg",
    alt: "Listing photo of a laundry room before and after a cleanup edit",
  },
];

const faqs = [
  {
    question: "What if I hire an agent later?",
    answer: "Forward them your delivery link. They can use the same photos and floor plan, and there is nothing to pay again.",
  },
  {
    question: "Can I use the photos on any listing site?",
    answer:
      "Yes. You get full rights to use your photos and floor plan on any listing site. If you later list with an agent, forward them your delivery link and they can use the same media. There is nothing to pay again.",
  },
  {
    question: "How fast do the photos come back?",
    answer:
      "Within 24 hours. You get two sizes of every photo: MLS size and full resolution.",
  },
  {
    question: "How is the floor plan measured?",
    answer:
      "We measure the home ourselves. It is a marketing floor plan, not a survey or an appraisal measurement. You get three versions: clean, with dimensions, and with dimensions and room names.",
  },
  {
    question: "My pool is covered and the yard is dormant. Can you help?",
    answer:
      "Yes. Send us your own photos of it in season and we can recreate that look in the listing photos. You receive both the as-shot and the edited versions, and edited images are labelled as edited.",
  },
  {
    question: "Can you remove trash cans or a driveway stain?",
    answer:
      "Small cleanup edits like trash cans, driveway stains and small distractions are done in our own app, Vellum, usually at no extra charge unless major changes are needed.",
  },
  {
    question: "What if it rains on shoot day?",
    answer:
      "We check the weather a couple of days before the shoot and adjust the time if needed.",
  },
  {
    question: "Do you shoot outside Central Arkansas?",
    answer:
      "We serve Central Arkansas, including Little Rock, Benton, Conway, Hot Springs and the surrounding areas. Call (501) 502-2925 if you are not sure your home is in range.",
  },
];

function Bullets({ items }: { items: string[] }) {
  return (
    <ul className="space-y-3">
      {items.map((item) => (
        <li key={item} className="flex gap-3 text-sm leading-relaxed text-fg-strong md:text-base">
          <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-crimson" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

export default function FsboPage() {
  const { packages, addOns, guarantee } = realEstatePricing;
  const addOn = (t: string) => addOns.find((a) => a.title === t);
  const floorPlan = addOn("2D Floor Plan");
  const tour = addOn("3D Virtual Tour");

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-white/5">
        <div className="mx-auto grid max-w-[1280px] gap-12 px-6 py-20 md:px-12 md:py-28 lg:grid-cols-[1.1fr_1fr] lg:items-center">
          <div>
            <Eyebrow>For sale by owner</Eyebrow>
            <h1 className="mt-6 font-display text-[clamp(34px,6vw,68px)] font-extralight leading-[1.05] tracking-tight text-fg">
              Selling it yourself?{" "}
              <span className="text-fg-secondary">List it like the pros do.</span>
            </h1>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-fg-strong md:text-lg">
              Listing photos back within 24 hours, a floor plan we measure
              ourselves, and full rights to use both on any listing site. Plus a
              free calculator to help you price it.
            </p>
            <div className="mt-10 flex flex-col gap-4 sm:flex-row">
              <Link href={ORDER_HREF} className={btnPrimary}>
                Book your shoot
              </Link>
              <a href={CALL_HREF} target="_blank" rel="noopener noreferrer" className={btnConsult}>
                {SERVICE_CALLS.fsbo.label}
              </a>
            </div>
            <p className="mt-5 text-sm text-fg-secondary">
              Central Arkansas <Link href="/zillow-showcase" className="underline underline-offset-2">Zillow Showcase provider</Link>, backed by {GOOGLE_REVIEW_COUNT} five-star Google reviews.
            </p>
          </div>
          <div className="relative aspect-[16/10] overflow-hidden rounded-lg border border-white/5 bg-[#111]">
            <Image
              src="/images/real-estate/little-rock-twilight-exterior.jpg"
              alt="Twilight exterior of a single family home photographed by Avery & Bryant in Little Rock, Arkansas"
              fill
              priority
              sizes="(min-width: 1024px) 560px, 100vw"
              className="object-cover"
            />
          </div>
        </div>
      </section>

      <section className="border-b border-white/5 py-20 md:py-28">
        <div className="mx-auto max-w-[1280px] space-y-4 px-6 md:px-12">
          <details open className="group rounded border border-white/5 bg-card hover:border-crimson/20 [&[open]]:border-crimson/20">
            <summary className="min-h-[44px] cursor-pointer px-6 py-5 text-fg">
              <span className="block font-display text-xl">Step 1: Photos</span>
              <span className="text-sm text-fg-secondary">Fast, sharp, and sized for every site.</span>
            </summary>
            <div className="grid gap-8 px-6 pb-6 lg:grid-cols-2">
              <Bullets items={photoFacts} />
              <div className="relative aspect-[3/2] overflow-hidden rounded-lg">
                <Image src="/images/services/photos/white-kitchen-little-rock.jpg" alt="White kitchen in a Little Rock home photographed by Avery & Bryant" fill sizes="(min-width: 1024px) 560px, 100vw" className="object-cover" />
              </div>
            </div>
          </details>
          <details className="group rounded border border-white/5 bg-card hover:border-crimson/20 [&[open]]:border-crimson/20">
            <summary className="min-h-[44px] cursor-pointer px-6 py-5 text-fg">
              <span className="block font-display text-xl">Step 2: Floor plan</span>
              <span className="text-sm text-fg-secondary">Measured by us. Three versions.</span>
            </summary>
            <div className="px-6 pb-6">
              <div className="grid gap-6 md:grid-cols-3">
                {floorPlanVersions.map((plan) => (
                  <figure key={plan.file} className="min-w-0">
                    <a href={`/images/services/floor-plans/floor-plan-sample-${plan.file}.jpg`} target="_blank" rel="noopener noreferrer" className="relative block aspect-[4/3] overflow-hidden rounded bg-white">
                      <Image src={`/images/services/floor-plans/floor-plan-sample-${plan.file}.jpg`} alt={plan.alt} fill sizes="(min-width: 768px) 360px, 100vw" className="object-contain" />
                    </a>
                    <figcaption className="mt-3 text-sm text-fg-strong">{plan.caption}</figcaption>
                  </figure>
                ))}
              </div>
              <p className="mt-6 text-sm text-crimson-text">A marketing floor plan, not a survey or appraisal.</p>
            </div>
          </details>
          <details className="group rounded border border-white/5 bg-card hover:border-crimson/20 [&[open]]:border-crimson/20">
            <summary className="min-h-[44px] cursor-pointer px-6 py-5 text-fg">
              <span className="block font-display text-xl">Step 3: Edits</span>
              <span className="text-sm text-fg-secondary">Small distractions gone. Wrong season fixed.</span>
            </summary>
            <div className="space-y-8 px-6 pb-6">
              <div className="max-w-3xl">
                <h3 className="font-display text-xl text-fg">Cleanup edits</h3>
                <p className="mt-3 text-sm leading-relaxed text-fg-secondary">We remove small things like trash cans and driveway stains in our own app, <Link href="/vellum" className="underline underline-offset-2">Vellum</Link>, usually at no extra charge unless major changes are needed.</p>
                <div className="mt-6 min-w-0">
                  <BeforeAfter pairs={cleanupPair} sizes="(min-width: 1024px) 700px, 100vw" />
                  <p className="mt-3 text-xs text-fg-secondary">A cleanup edit. Drag the line to compare.</p>
                </div>
              </div>
              <div className="max-w-3xl">
                <h3 className="font-display text-xl text-fg">The seasonal fix</h3>
                <p className="mt-3 text-sm leading-relaxed text-fg-secondary">Pool covered or yard dormant? Send us your own photos of it in season and we can recreate that look in the listing photos. You get both the as-shot and the edited versions, and edited images are labelled as edited.</p>
                {/* // TODO(asset): real exterior seasonal before/after (covered pool, dormant yard) */}
              </div>
            </div>
          </details>
        </div>
      </section>

      {/* Yours to use */}
      <section className="border-b border-white/5 bg-[rgba(17,17,17,0.35)] py-20 md:py-28">
        <div className="mx-auto max-w-[1280px] px-6 md:px-12">
          <p className="text-[10px] uppercase tracking-[0.3em] text-crimson-text">
            Yours to use
          </p>
          <h2 className="mt-4 max-w-3xl font-display text-[clamp(28px,5vw,44px)] font-light tracking-tight text-fg">
            Pay once. Use it anywhere.
          </h2>
          <div className="mt-10 max-w-3xl">
            <Bullets items={ownershipFacts} />
          </div>

        </div>
      </section>

      {/* Extras */}
      <section className="border-b border-white/5 py-20 md:py-28">
        <div className="mx-auto max-w-[1280px] px-6 md:px-12">
          <p className="text-[10px] uppercase tracking-[0.3em] text-crimson-text">
            Also included or available
          </p>
          <h2 className="mt-4 font-display text-[clamp(28px,5vw,44px)] font-light tracking-tight text-fg">
            The rest of the launch.
          </h2>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {extras.map((x) => (
              <div key={x.title} className="rounded-lg border border-white/5 bg-card p-6 md:p-8">
                <h3 className="font-display text-lg font-medium text-fg">{x.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-fg-secondary">{x.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Calculator */}
      <section className="border-b border-white/5 bg-[rgba(17,17,17,0.35)] py-20 md:py-28">
        <div className="mx-auto max-w-[1280px] px-6 md:px-12">
          <div className="grid gap-10 rounded-lg border border-crimson/20 bg-[rgba(10,10,10,0.6)] p-8 md:grid-cols-[1.4fr_1fr] md:items-center md:p-12">
            <div>
              <p className="text-[10px] uppercase tracking-[0.3em] text-crimson-text">
                Free tool
              </p>
              <h2 className="mt-4 font-display text-[clamp(26px,4vw,40px)] font-light tracking-tight text-fg">
                Not sure what to ask?{" "}
                <span className="text-fg-secondary">Run the numbers.</span>
              </h2>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-fg-strong">
                Look up your address to find nearby sales, or type in a few you
                know, and get a price range for your home. Then see what you
                would walk away with after the payoff, closing costs and
                Arkansas transfer tax.
              </p>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-fg-secondary">
                Math on recent sales, not an appraisal. Your numbers stay in
                your browser; only an address you choose to look up is sent to
                our data providers, to find nearby sales.
              </p>
            </div>
            <div className="md:text-right">
              <Link href="/home-value-calculator" className={btnPrimary}>
                Open the calculator
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section className="border-b border-white/5 py-20 md:py-28">
        <div className="mx-auto max-w-[1280px] px-6 md:px-12">
          <p className="text-[10px] uppercase tracking-[0.3em] text-crimson-text">
            What it costs
          </p>
          <h2 className="mt-4 max-w-3xl font-display text-[clamp(28px,5vw,44px)] font-light tracking-tight text-fg">
            Your price, before you book.
          </h2>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-fg-secondary">
            Photo shoots are priced by the number of photos delivered. Enter
            your home&apos;s size when you book and you see the exact price
            before you confirm anything.
          </p>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {packages.map((pkg) => (
              <div
                key={pkg.name}
                className={`flex flex-col rounded-lg border bg-card p-6 md:p-8 ${
                  pkg.recommended ? "border-crimson/30" : "border-white/5"
                }`}
              >
                <h3 className="font-display text-lg font-medium text-fg">{pkg.name}</h3>
                <p className="mt-2 font-display text-3xl font-extralight text-crimson">
                  {pkg.price}
                </p>
                {pkg.bestFor && (
                  <p className="mt-3 text-sm leading-relaxed text-fg-secondary">{pkg.bestFor}</p>
                )}
                {pkg.keyInclusions && (
                  <ul className="mt-5 space-y-2 text-sm text-fg-strong">
                    {pkg.keyInclusions.slice(0, 3).map((k) => (
                      <li key={k} className="flex gap-2">
                        <span aria-hidden="true" className="text-crimson">
                          &#10003;
                        </span>
                        <span>{k}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>

          <p className="mt-6 text-sm text-fg-strong">Every package comes with your own property web page.</p>

          {(floorPlan || tour) && (
            <dl className="mt-8 grid max-w-2xl gap-x-10 sm:grid-cols-2">
              {[floorPlan, tour].map(
                (a) =>
                  a && (
                    <div
                      key={a.title}
                      className="flex items-baseline justify-between gap-4 border-t border-white/10 py-3 text-sm"
                    >
                      <dt className="text-fg-strong">{`${a.title} on its own`}</dt>
                      <dd className="tabular-nums text-fg">{a.price}</dd>
                    </div>
                  ),
              )}
            </dl>
          )}

          <p className="mt-8 max-w-2xl text-xs leading-relaxed text-fg-secondary">
            {`Every shoot is backed by our ${guarantee.name}.`}{" "}
            <Link href="/real-estate" className="text-fg-strong underline underline-offset-2 hover:text-white">
              See every package and add-on
            </Link>
            .
          </p>

          <div className="mt-10">
            <Link href={ORDER_HREF} className={btnPrimary}>
              See your price and book
            </Link>
          </div>
        </div>
      </section>

      <FaqSection faqs={faqs} />

      {/* Free call */}
      <section
        aria-label="Book a free call"
        className="border-t border-white/5 bg-[rgba(17,17,17,0.35)] py-20 md:py-24"
      >
        <div className="mx-auto max-w-[1280px] px-6 md:px-12">
          <div className="grid items-center gap-10 rounded-lg border border-white/5 bg-[rgba(10,10,10,0.6)] p-8 md:grid-cols-[1.4fr_1fr] md:gap-12 md:p-12">
            <div>
              <div className="inline-flex items-center gap-3">
                <span aria-hidden="true" className="h-px w-8 bg-amber-300" />
                <span className="text-[10px] font-medium uppercase tracking-[0.25em] text-amber-200/90">
                  {SERVICE_CALLS.fsbo.eyebrow}
                </span>
              </div>
              <h2 className="mt-5 font-display text-[clamp(24px,4vw,36px)] font-light tracking-tight text-fg">
                Questions before you book?
              </h2>
              <p className="mt-4 text-base leading-relaxed text-fg-strong">
                Tell us about the home and what you are planning. We will tell
                you what to shoot and what it costs.
              </p>
            </div>
            <div className="flex flex-col gap-3 md:items-end">
              <a href={CALL_HREF} target="_blank" rel="noopener noreferrer" className={btnConsult}>
                {SERVICE_CALLS.fsbo.label}
              </a>
              <p className="text-xs text-fg-secondary md:text-right">
                Or call (501) 502-2925
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="border-t border-white/5">
        <div className="mx-auto max-w-[1280px] px-6 py-20 text-center md:px-12 md:py-28">
          <h2 className="font-display text-[clamp(28px,5vw,48px)] font-light tracking-tight text-fg">
            Ready when your home is.
          </h2>
          <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link href={ORDER_HREF} className={btnPrimary}>
              Book your shoot
            </Link>
            <Link
              href="/home-value-calculator"
              className="inline-flex min-h-[44px] items-center justify-center rounded border border-white/15 px-8 py-3.5 text-[11px] uppercase tracking-[0.2em] text-fg-strong transition-all hover:border-white/30 hover:text-white"
            >
              Price your home first
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
