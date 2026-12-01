import type { Metadata } from "next";
import Link from "next/link";
import { Eyebrow } from "@/components/eyebrow";
import { FaqSection } from "@/components/faq-section";
import { HomeValueCalculator } from "@/components/home-value-calculator";

const title = "Home Value and Net Proceeds Calculator | Avery & Bryant";
const description =
  "Estimate a price range for your home from the recent sales you enter, see what you would walk away with, and check a monthly payment. Free, private, runs in your browser.";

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
    question: "Why do I have to enter the sales myself?",
    answer:
      "Sold prices in Arkansas live in the agents' MLS, which is licensed, not public. Rather than guess, the calculator works from sales you can see and check yourself, so you know exactly where every number came from.",
  },
  {
    question: "Where do I find recent sales near me?",
    answer:
      "Use the recently sold filter on the public home search sites, or look up sales records on your county assessor's website. Pick homes sold in the last 6 months, within about a mile, within about 20 percent of your size, and similar in age and condition.",
  },
  {
    question: "Does anything I type get saved or sent?",
    answer:
      "No. The calculator runs entirely in your browser. Nothing is stored or sent to us.",
  },
  {
    question: "What is the Arkansas transfer tax?",
    answer:
      "Arkansas charges a real property transfer tax of $3.30 per $1,000 of the sale price on each deed. Unless the contract says otherwise, the seller and the buyer each pay half. The calculator fills that in and lets you change it.",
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
            Enter a few recent sales, get a price range for your home, then see
            what you would walk away with. Buying instead? The second tab
            figures a monthly payment.
          </p>
          <p className="mt-4 max-w-xl text-sm leading-relaxed text-fg-secondary">
            This is math on the sales you enter, not an appraisal and not a
            broker&apos;s price opinion.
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
