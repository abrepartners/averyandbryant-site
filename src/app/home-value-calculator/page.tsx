import type { Metadata } from "next";
import Link from "next/link";
import { Eyebrow } from "@/components/eyebrow";
import { FaqSection } from "@/components/faq-section";
import { HomeValueCalculator } from "@/components/home-value-calculator";
import { AR_TRANSFER_TAX_TEXT } from "@/lib/transfer-tax";

const title = "Home Value and Net Proceeds Calculator | Avery & Bryant";
const description =
  "Estimate a price range for your Arkansas home from nearby sales the calculator looks up or sales you enter, see what you would walk away with, and check a monthly payment. Free.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/home-value-calculator" },
  openGraph: {
    type: "website",
    title,
    description,
    url: "/home-value-calculator",
    siteName: "Avery & Bryant",
  },
};

const faqs = [
  {
    question: "Is this an appraisal?",
    answer:
      "No. It is math on the sales you type in: each sale price divided by its square feet, applied to your home's size. It is not an appraisal and not a broker's price opinion. A lender's appraisal or a local agent's opinion looks at far more than size.",
  },
  {
    question: "Where do the nearby sales come from?",
    answer:
      "When address lookup is on, the calculator asks our data provider, RentCast, for homes near you that sold in the last 12 months, taken from public property records, and shows the source and the date. When it is off, or you prefer, you enter sales you can see and check yourself.",
  },
  {
    question: "Where do I find recent sales near me?",
    answer:
      "Use the recently sold filter on the public home search sites, or look up sales records on your county assessor's website. Our rule of thumb: homes sold in the last 3 to 6 months, within about a mile, within about 20 percent of your size, with similar bedrooms and bathrooms. Fewer than three? Widen the distance or the time window one step at a time.",
  },
  {
    question: "Does anything I type get saved or sent?",
    answer:
      "Your numbers stay in your browser. If you look up an address, that address is sent to our data providers (the U.S. Census Bureau's address finder and RentCast) to find nearby sales, and we keep the result for 30 days so a repeat lookup costs nothing. If you enter sales by hand, nothing is sent.",
  },
  {
    question: "What is the Arkansas transfer tax?",
    answer: `${AR_TRANSFER_TAX_TEXT} The calculator fills in the rate and leaves your share for you to enter.`,
  },
  {
    question: "Where does the 28 percent figure come from?",
    answer:
      "It is a common rule of thumb: keep your monthly housing cost at or under 28 percent of your gross monthly income. It is a starting point, not a lending rule. Your lender looks at your whole picture.",
  },
];

export default function HomeValueCalculatorPage() {
  return (
    <>
      <section className="border-b border-white/5 py-20 md:py-28">
        <div className="mx-auto max-w-[1280px] px-6 md:px-12">
          <Eyebrow>Free tool</Eyebrow>
          <h1 className="mt-6 max-w-3xl font-display text-[clamp(32px,6vw,64px)] font-extralight leading-[1.05] tracking-tight text-fg">
            What is your home worth?{" "}
            <span className="text-fg-secondary">Start with what sold nearby.</span>
          </h1>
          <p className="mt-6 max-w-xl text-base leading-relaxed text-fg-strong md:text-lg">
            Look up your address to find nearby sales, or enter a few you
            know. Get a price range for your home, then see what you would
            walk away with. Buying instead? The second tab
            figures a monthly payment.
          </p>
          <p className="mt-4 max-w-xl text-sm leading-relaxed text-fg-secondary">
            This is math on recent sales near you. This is not an appraisal or
            a broker&apos;s price opinion.
          </p>
        </div>
      </section>

      <section id="calculator" className="scroll-mt-20 py-16 md:py-24">
        <div className="mx-auto max-w-[1280px] px-6 md:px-12">
          <HomeValueCalculator />
        </div>
      </section>

      <section className="border-t border-white/5 py-20 md:py-24">
        <div className="mx-auto grid max-w-[1280px] gap-8 px-6 md:grid-cols-[1.4fr_1fr] md:items-center md:px-12">
          <div>
            <p className="text-[10px] uppercase tracking-[0.3em] text-crimson-text">
              Selling it yourself?
            </p>
            <h2 className="mt-4 font-display text-[clamp(26px,4vw,40px)] font-light tracking-tight text-fg">
              Price it right, then make it look the part.
            </h2>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-fg-secondary">
              Listing photos and a floor plan that are yours to use on any
              listing site, back within 24 hours.
            </p>
          </div>
          <div className="md:text-right">
            <Link
              href="/fsbo"
              className="inline-flex min-h-[44px] items-center justify-center rounded bg-crimson px-8 py-3.5 text-[11px] uppercase tracking-[0.2em] text-white transition-all hover:bg-crimson-dark hover:shadow-[0_8px_32px_rgba(196,18,48,0.25)]"
            >
              See what sellers get
            </Link>
          </div>
        </div>
      </section>

      <FaqSection faqs={faqs} />
    </>
  );
}
