import { HeroLotLand } from "@/components/heroes/hero-lot-land";
import { OrderLink } from "@/components/order-link";
import { ConsultCTA } from "@/components/consult-cta";
import { FaqSection } from "@/components/faq-section";
import { PackageCard } from "@/components/pricing/package-card";
import { AddOnsGrid } from "@/components/pricing/add-ons-grid";
import { GuaranteeBadge } from "@/components/pricing/guarantee-badge";
import { lotLandPricing } from "@/lib/pricing";
import { PortfolioVideos } from "@/components/portfolio-videos";
import { BeforeAfter } from "@/components/before-after";

export const metadata = {
  alternates: { canonical: "/lot-land" },
  title:
    "Lot & Land Media: Aerial Parcel Kit, Land Marketing System & Vision Blueprint | Avery & Bryant",
  description:
    "Professional aerial drone photography, ground-level photos, and video flyovers for lots, land, and development sites across Central Arkansas. Packages from $249, with labeled concept renderings available.",
};

const sellingPoints = [
  {
    title: "Aerial Parcel Shots",
    description:
      "Drone photography that shows lot shape, acreage and access from a perspective buyers can't get on foot. Boundary overlays are drawn from the source you provide and are illustrative.",
  },
  {
    title: "Neighboring Features",
    description:
      "We capture what's around the property: roads, utilities, water features, schools, and shopping. Context sells land.",
  },
  {
    title: "Development Potential",
    description:
      "Aerial views that help buyers and developers picture the site. Marketing media, not an engineering or survey product.",
  },
  {
    title: "FAA-Licensed Pilots",
    description:
      "Every flight is operated by FAA Part 107 certified pilots with full insurance coverage. Professional and compliant.",
  },
];

const steps = [
  {
    number: "01",
    title: "Book Online",
    description: "Pick your date and services in under 2 minutes.",
  },
  {
    number: "02",
    title: "We Shoot",
    description: "Our team arrives on site and captures everything.",
  },
  {
    number: "03",
    title: "Get Your Media",
    description: "Edited photos delivered within 24 hours. Video delivered within 48 hours.",
  },
];

const faqs = [
  {
    question: "How much does land photography cost in Arkansas?",
    answer:
      "Pricing depends on acreage and the package you choose. Every land package and add-on is listed on this page, and you can compare pricing across all property types on our pricing page. You will see your exact total when you book online.",
  },
  {
    question: "How fast do we get our media?",
    answer:
      "Photos are delivered within 24 hours of the shoot. Video delivery is within 48 hours, and most land shoots arrive sooner. Rush delivery is available if your listing needs to go live fast.",
  },
  {
    question: "Do you shoot land in Little Rock and Central Arkansas?",
    answer:
      "Yes. We're based in Little Rock at (501) 502-2925 and cover Central Arkansas, including Little Rock, Benton, Conway, Hot Springs, and surrounding areas. Rural parcels are part of the job.",
  },
  {
    question: "Are your drone pilots FAA certified?",
    answer:
      "Yes. Every flight is operated by an FAA Part 107 certified pilot with full insurance coverage. Professional, compliant aerial work is the foundation of every land shoot we do.",
  },
  {
    question: "Can you show property boundary lines on aerial photos?",
    answer:
      "Yes. Boundary overlays are available as a land add-on. We draw the lot lines on the aerial images from the boundary source you provide (plat, survey or GIS). The overlay is illustrative marketing media, not a survey, and should not be relied on for legal boundaries.",
  },
  {
    question: "What if I am not happy with the media?",
    answer:
      "Every shoot is backed by our Satisfaction Reshoot Guarantee. Report an issue with our work within 7 days of delivery and we will reshoot it free.",
  },
];

export default function LotLandPage() {
  const { packages, addOns, guarantee } = lotLandPricing;

  return (
    <>
      <HeroLotLand />

      {/* ── DELIVERED FILMS AND REELS ── */}
      <PortfolioVideos vertical="lot-land" />

      <section className="border-t border-white/5 py-24 md:py-32">
        <div className="mx-auto max-w-[1280px] px-6 md:px-12">
          <p className="text-[10px] uppercase tracking-[0.3em] text-crimson-text">
            Lot lines
          </p>
          <h2 className="mt-4 font-display text-[clamp(28px,5vw,48px)] font-light tracking-tight text-fg">
            Same ground.{" "}
            <span className="text-fg-secondary">Every lot on it.</span>
          </h2>
          <div className="mt-12">
            <BeforeAfter
              pairs={[
                {
                  label: "Lot lines",
                  before: "/images/lot-land/cabot-subdivision-aerial.jpg",
                  after: "/images/lot-land/cabot-subdivision-lot-lines.jpg",
                  alt: "Subdivision in Cabot, Arkansas",
                  beforeLabel: "Aerial",
                  afterLabel: "Lot lines",
                  beforeAlt:
                    "Top down drone photo of a subdivision under construction around a pond in Cabot, Arkansas",
                  afterAlt:
                    "The same Cabot, Arkansas subdivision with white lot lines drawn over the drone photo",
                },
              ]}
              sizes="(min-width: 1280px) 1184px, 100vw"
            />
          </div>
          <p className="mt-6 max-w-2xl text-sm leading-relaxed text-fg-secondary">
            One subdivision in Cabot, before and after we drew the lots. Drag the
            line. Overlays are illustrative marketing media, not a survey.
          </p>
          <a
            href="#packages"
            className="mt-4 flex min-h-[44px] w-fit items-center text-sm text-fg underline decoration-white/30 underline-offset-[6px] transition-colors hover:decoration-crimson"
          >
            Included in the Land Marketing System
          </a>
        </div>
      </section>

      {/* ── PACKAGES ── */}
      <section id="packages" className="scroll-mt-24 py-24 md:py-32">
        <div className="mx-auto max-w-[1280px] px-6 md:px-12">
          <p className="text-[10px] uppercase tracking-[0.3em] text-crimson-text">
            Packages
          </p>
          <h2 className="mt-4 font-display text-[clamp(28px,5vw,48px)] font-light tracking-tight text-fg">
            Land doesn&apos;t sell itself.{" "}
            <span className="text-fg-secondary">But great media helps.</span>
          </h2>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-fg-secondary">
            Everything here is marketing media, not a survey. Boundary overlays
            are illustrative and drawn from the boundary source you provide.
          </p>

          <div className="mt-16 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {packages.map((pkg) => (
              <PackageCard key={pkg.name} pkg={pkg} vertical="lot-land" />
            ))}
          </div>

          <div className="mt-12">
            <GuaranteeBadge guarantee={guarantee} />
          </div>
        </div>
      </section>

      {/* ── À LA CARTE ── */}
      <AddOnsGrid addOns={addOns} vertical="lot-land" />

      {/* ── WHY A&B ── */}
      <section className="border-t border-white/5 py-24 md:py-32">
        <div className="mx-auto max-w-[1280px] px-6 md:px-12">
          <p className="text-[10px] uppercase tracking-[0.3em] text-crimson-text">
            Why Avery & Bryant
          </p>
          <h2 className="mt-4 font-display text-[clamp(28px,5vw,48px)] font-light tracking-tight text-fg">
            Buyers need to see the potential.{" "}
            <span className="text-fg-secondary">We show it.</span>
          </h2>

          <div className="mt-16 grid gap-8 md:grid-cols-2">
            {sellingPoints.map((point) => (
              <div key={point.title} className="flex gap-6">
                <div className="mt-1 h-2 w-2 shrink-0 rounded-full bg-crimson" />
                <div>
                  <h3 className="font-display text-lg font-medium text-fg">
                    {point.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-fg-secondary">
                    {point.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── HOW IT WORKS ── */}
      <section className="border-t border-white/5 py-24 md:py-32">
        <div className="mx-auto max-w-[1280px] px-6 md:px-12">
          <p className="text-[10px] uppercase tracking-[0.3em] text-crimson-text">
            How It Works
          </p>
          <h2 className="mt-4 font-display text-[clamp(28px,5vw,48px)] font-light tracking-tight text-fg">
            Three steps. <span className="text-fg-secondary">That&apos;s it.</span>
          </h2>

          <div className="mt-16 grid gap-8 md:grid-cols-3">
            {steps.map((step) => (
              <div
                key={step.number}
                className="rounded border border-white/5 bg-[rgba(17,17,17,0.5)] p-8 transition-all duration-500 hover:border-crimson/20"
              >
                <span className="font-display text-4xl font-extralight text-crimson">
                  {step.number}
                </span>
                <h3 className="mt-4 font-display text-lg font-medium text-fg">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-fg-secondary">
                  {step.description}
                </p>
              </div>
            ))}
          </div>

          <p className="mt-12 text-center text-sm text-fg-secondary">
            Serving Arkansas land agents and developers.
          </p>
        </div>
      </section>

      {/* ── FAQ ── */}
      <FaqSection faqs={faqs} />

      <ConsultCTA
        interest="lot-land"
        headline="Land shoot questions before booking?"
        subhead="Acreage, boundaries, access, timing: tell us about the property on a quick call and we'll scope the right aerial package in minutes."
      />

      {/* ── CTA ── */}
      <section className="border-t border-white/5">
        <div className="mx-auto max-w-[1280px] px-6 py-24 text-center md:px-12 md:py-32">
          <p className="text-[10px] uppercase tracking-[0.3em] text-crimson-text">
            Get Started
          </p>
          <h2 className="mt-4 font-display text-[clamp(28px,5vw,48px)] font-light tracking-tight text-fg">
            Ready to move that listing?
          </h2>
          <p className="mx-auto mt-4 max-w-lg text-base leading-relaxed text-fg-secondary md:text-lg">
            Book a shoot in under 2 minutes. Aerial media that helps buyers see
            what you already know.
          </p>
          <div className="mt-10">
            <OrderLink
              vertical="lot-land"
              className="inline-block rounded bg-crimson px-8 py-3.5 text-[11px] uppercase tracking-[0.2em] text-white transition-all hover:bg-crimson-dark hover:shadow-[0_8px_32px_rgba(196,18,48,0.25)]"
            >
              Book Now
            </OrderLink>
          </div>
        </div>
      </section>
    </>
  );
}
