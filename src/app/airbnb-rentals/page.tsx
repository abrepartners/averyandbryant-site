import Image from "next/image";
import { HeroAirbnbRentals } from "@/components/heroes/hero-airbnb-rentals";
import { OrderLink } from "@/components/order-link";
import { ConsultCTA } from "@/components/consult-cta";
import { FaqSection } from "@/components/faq-section";
import { PackageCard } from "@/components/pricing/package-card";
import { AddOnsGrid } from "@/components/pricing/add-ons-grid";
import { GuaranteeBadge } from "@/components/pricing/guarantee-badge";
import { airbnbPricing } from "@/lib/pricing";
import { TOTAL_EXPLAINED, TRAVEL_EXAMPLE, FREE_TRAVEL_MILES, STUDIO_AREA } from "@/lib/travel-fee";
import { TravelNote } from "@/components/pricing/travel-fee";
import { RentalPackageGuide } from "@/components/pricing/rental-package-guide";
import { PortfolioVideos } from "@/components/portfolio-videos";

export const metadata = {
  alternates: { canonical: "/airbnb-rentals" },
  title:
    "Airbnb / Rentals Media: Revenue Ready Kit, Boost System & 5-Star Showcase | Avery & Bryant",
  description:
    "Professional photography, video tours, drone, and twilight media for Airbnb and short-term rental properties across Arkansas. Packages from $449 with a satisfaction reshoot guarantee.",
};

const heroFrame = {
  src: "/images/airbnb-rentals/hot-springs-living-room.jpg",
  alt: "Styled living room with a wood plank ceiling, a sectional sofa and a wall of windows onto the deck in a short term rental cabin in Hot Springs, Arkansas",
};

type RentalShot = { src: string; alt: string };
type RentalGroup = { label: string; note: string; shots: RentalShot[] };

/**
 * Grouped by look, not by property, because the sets are not uniform: one
 * property has no exterior at all and another was shot in a single room. The
 * column count follows the item count so a short band never leaves a hole.
 */
function galleryGridClass(count: number) {
  if (count === 1) return "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3";
  if (count === 2) return "grid-cols-1 sm:grid-cols-2";
  return "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3";
}

const rentalGroups: RentalGroup[] = [
  {
    label: "Lake cabin",
    note: "Timber, bunks and a covered deck, plus the aerial that sells the water.",
    shots: [
      {
        src: "/images/airbnb-rentals/hot-springs-bunk-room.jpg",
        alt: "Bunk room with log beds in a short term rental lake cabin in Hot Springs, Arkansas",
      },
      {
        src: "/images/airbnb-rentals/hot-springs-deck.jpg",
        alt: "Covered deck with wood chairs and a table under a timber ceiling at a short term rental cabin in Hot Springs, Arkansas",
      },
      {
        src: "/images/airbnb-rentals/hot-springs-aerial.jpg",
        alt: "Aerial photo of a wooded lakefront lined with covered boat docks in Hot Springs, Arkansas, with the mountains on the horizon",
      },
    ],
  },
  {
    label: "City rental",
    note: "Hotel clean, shot tight, for a guest comparing listings on a phone.",
    shots: [
      {
        src: "/images/airbnb-rentals/north-little-rock-guest-bedroom.jpg",
        alt: "Guest bedroom made up with white hotel bedding in a short term rental in North Little Rock, Arkansas",
      },
      {
        src: "/images/airbnb-rentals/north-little-rock-bathroom.jpg",
        alt: "Marble shower with a folded towel niche in a short term rental in North Little Rock, Arkansas",
      },
    ],
  },
  {
    label: "Neutral luxe interiors",
    note: "Cream, cane and brass, photographed room by room.",
    shots: [
      {
        src: "/images/airbnb-rentals/neutral-luxe-rental-primary-bedroom-canopy-bed.jpg",
        alt: "Primary bedroom in a short term rental, with a cane canopy bed, layered cream bedding and a glass balcony door behind full length drapes",
      },
      {
        src: "/images/airbnb-rentals/neutral-luxe-rental-living-room-sectional.jpg",
        alt: "Living room in a short term rental, with a cream sectional under a large gold framed canvas and a round fluted white coffee table",
      },
      {
        src: "/images/airbnb-rentals/neutral-luxe-rental-two-tone-kitchen.jpg",
        alt: "Kitchen in a short term rental, with cream upper cabinets over stained oak lowers, white subway tile, quartz counters and a stainless range",
      },
    ],
  },
  {
    label: "Glass sunroom in the woods",
    note: "One room, three ways: the wall of glass, the wood stove, the table.",
    shots: [
      {
        src: "/images/airbnb-rentals/glass-sunroom-rental-living-area-fall-woods.jpg",
        alt: "Glass walled sunroom in a short term rental, with a leather sofa, velvet chairs, and fall woods and a neighboring house beyond the glass",
      },
      {
        src: "/images/airbnb-rentals/glass-sunroom-rental-wood-stove-green-tile.jpg",
        alt: "Short term rental sunroom, with emerald velvet chairs beside a lit wood stove on a glossy green tile wall and firewood stacked alongside",
      },
      {
        src: "/images/airbnb-rentals/glass-sunroom-rental-dining-table-glass-wall.jpg",
        alt: "Dining end of the sunroom, with a black table and amber chairs at a full height glass wall facing a neighboring two story house",
      },
    ],
  },
  {
    label: "Modern cabin on stilts",
    note: "Exterior, deck and interior, all shot in fall color.",
    shots: [
      {
        src: "/images/airbnb-rentals/stilt-cabin-rental-exterior-fire-pit.jpg",
        alt: "Modern short term rental cabin on black steel stilts in a fall oak forest, with a cable rail deck and a stone fire pit",
      },
      {
        src: "/images/airbnb-rentals/stilt-cabin-rental-deck-lounge-fall-canopy.jpg",
        alt: "Deck of the stilt cabin rental, with a rope daybed and striped chairs behind cable railing, under a thinning oak canopy and open sky",
      },
      {
        src: "/images/airbnb-rentals/stilt-cabin-rental-bedroom-open-deck-doors.jpg",
        alt: "Open plan interior of the stilt cabin rental, with a king bed, a curved olive sofa and sliding doors open onto the deck",
      },
    ],
  },
];

const sellingPoints = [
  {
    // The Airbnb photography study is cited once on this page, in the hero,
    // with its source. It is not repeated here.
    title: "Photo Sequencing Guide",
    description:
      "Every kit includes an Airbnb photo sequencing guide, so your cover shot and the first five photos do the work when a guest is comparing listings on a phone.",
  },
  {
    title: "Amenity Showcase",
    description:
      "We highlight the details guests search for: hot tubs, kitchens, outdoor spaces, unique decor, and views.",
  },
  {
    title: "Interior Styling Guidance",
    description:
      "We advise on simple staging tweaks that photograph well and help your listing compete at higher nightly rates.",
  },
  {
    title: "Fast Turnaround",
    description:
      "Photos delivered within 48 hours. Your listing goes live faster, and you start earning sooner.",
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
    description: "Our team arrives on time and captures everything.",
  },
  {
    number: "03",
    title: "Get Your Media",
    description: "Edited photos and video delivered within 48 hours.",
  },
];

const faqs = [
  {
    question: "How much does Airbnb photography cost in Arkansas?",
    answer:
      `Pricing depends on the size of the property and the package you choose, and every package and add-on is listed on this page. The package price is not the whole total. ${TOTAL_EXPLAINED} For example: ${TRAVEL_EXAMPLE.sentence} The travel fees are listed on our pricing page.`,
  },
  {
    question: "How fast do we get our media?",
    answer:
      "Standard delivery is within 48 hours of the shoot, and most rental shoots arrive sooner. Need your listing live for the weekend? Rush delivery is available as an add-on.",
  },
  {
    question:
      "Do you photograph short term rentals in Little Rock and Central Arkansas?",
    answer:
      `Yes. We're based in Little Rock at (501) 502-2925 and cover Central Arkansas, including Little Rock, Benton, Conway, Hot Springs, and surrounding areas. Shoots more than ${FREE_TRAVEL_MILES} driving miles from our studio in ${STUDIO_AREA} carry a travel fee, listed on our pricing page.`,
  },
  {
    question: "Do you offer drone photos for short term rentals?",
    answer:
      "Yes. Aerial photos and video are available on rental packages, and every flight is operated by an FAA Part 107 certified pilot with full insurance coverage.",
  },
  {
    question:
      "Does professional photography actually increase Airbnb bookings?",
    answer:
      "Airbnb has published its own study on this, which we cite at the top of this page. Results vary by property and market. What we control is the part guests see first: a cover shot that stops the scroll, a photo order that answers their questions, and amenities shown the way they search for them.",
  },
  {
    question: "What if I am not happy with the photos?",
    answer:
      "Every shoot is backed by our Satisfaction Reshoot Guarantee. Report an issue with our work within 7 days of delivery and we will reshoot it free.",
  },
];

/**
 * Plain answers to what rental owners ask on calls (2026-11-30). Package
 * names and prices read from airbnbPricing; the 3D tour item only renders
 * while a 3D tour add-on exists for this vertical.
 */
function ownersAsk(): { question: string; answer: string }[] {
  const { packages, addOns } = airbnbPricing;
  const [, boost, showcase] = packages;
  const tour = addOns.find((a) => /3D/i.test(a.title));
  const items = [
    {
      question: "Do I need video?",
      answer:
        "Video earns its place when you market the property yourself, on your own site or social media. If your bookings come only from the listing page, start with photos and drone.",
    },
    {
      question: "Vertical or horizontal?",
      answer: `Horizontal for a website or YouTube. Vertical for Instagram, TikTok and Facebook. Our reels are vertical and our cinematic video tours are horizontal: ${boost.name} includes one reel, and ${showcase.name} adds the cinematic video tour and a pack of reels.`,
    },
    ...(tour
      ? [
          {
            question: "Do I need a 3D tour?",
            answer: `It is optional. The ${tour.title} is an add-on at ${tour.price} and is not part of any rental package, so you can add it to whichever package you pick.`,
          },
        ]
      : []),
    {
      question: "Do I need another website?",
      answer:
        "No. If you already have a booking site, you need media that feeds it, not another site.",
    },
    {
      question: "My pool is closed or the trees are bare.",
      answer:
        "Book the inside now so your listing is current, and ask us about coming back for the outdoor spaces in season.",
    },
    {
      question: "I live out of state.",
      answer:
        "You do not need to be there. We need a door code or a local contact to let us in, and a shot list of what matters to you is welcome.",
    },
  ];
  return items;
}

export default function AirbnbRentalsPage() {
  const { packages, addOns, guarantee } = airbnbPricing;

  return (
    <>
      <HeroAirbnbRentals />

      {/* ── RECENT RENTALS (REAL DELIVERED WORK) ── */}
      <section className="border-b border-white/5 py-24 md:py-32">
        <div className="mx-auto max-w-[1280px] px-6 md:px-12">
          <p className="text-[10px] uppercase tracking-[0.3em] text-crimson-text">
            Recent Rentals
          </p>
          <h2 className="mt-4 font-display text-[clamp(28px,5vw,48px)] font-light tracking-tight text-fg">
            Rentals we have already shot.{" "}
            <span className="text-fg-secondary">
              Five properties. Five different looks.
            </span>
          </h2>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-fg-secondary">
            A lake cabin, a city rental, a neutral luxe interior, a glass
            sunroom in the woods, and a cabin on steel stilts. Same team, same
            standard, five very different properties to sell.
          </p>

          <figure className="mt-12">
            <div className="relative aspect-[16/9] overflow-hidden rounded-lg border border-white/5 bg-[#111]">
              <Image
                src={heroFrame.src}
                alt={heroFrame.alt}
                fill
                sizes="(min-width: 1280px) 1216px, 100vw"
                className="object-cover"
              />
            </div>
          </figure>

          <div className="mt-16 space-y-16">
            {rentalGroups.map((group) => (
              <div key={group.label}>
                <h3 className="font-display text-lg font-medium text-fg">
                  {group.label}
                </h3>
                <p className="mt-1 text-sm text-fg-secondary">{group.note}</p>
                <div
                  className={`mt-6 grid gap-6 ${galleryGridClass(
                    group.shots.length,
                  )}`}
                >
                  {group.shots.map((shot) => (
                    <figure key={shot.src}>
                      <div className="relative aspect-[4/3] overflow-hidden rounded-lg border border-white/5 bg-[#111]">
                        <Image
                          src={shot.src}
                          alt={shot.alt}
                          fill
                          sizes="(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw"
                          className="object-cover"
                        />
                      </div>
                    </figure>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── DELIVERED FILMS AND REELS ── */}
      <PortfolioVideos vertical="airbnb-rentals" />

      {/* ── WHICH PACKAGE FITS ── */}
      <section
        id="which-package"
        aria-labelledby="which-package-heading"
        className="scroll-mt-24 py-24 md:py-32"
      >
        <div className="mx-auto max-w-[1280px] px-6 md:px-12">
          <p className="text-[10px] uppercase tracking-[0.3em] text-crimson-text">
            Package Guide
          </p>
          <h2
            id="which-package-heading"
            className="mt-4 font-display text-[clamp(28px,5vw,48px)] font-light tracking-tight text-fg"
          >
            Which package fits my rental?{" "}
            <span className="text-fg-secondary">Three questions.</span>
          </h2>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-fg-secondary">
            Tap an answer to each one. Every package is still listed in full
            below.
          </p>

          <div className="mt-12">
            <RentalPackageGuide packages={packages} />
          </div>

          <div
            id="owners-ask"
            aria-labelledby="owners-ask-heading"
            role="region"
            className="mt-20"
          >
            <h3
              id="owners-ask-heading"
              className="font-display text-lg font-medium text-fg"
            >
              Owners ask us
            </h3>
            <dl className="mt-6 grid gap-4 md:grid-cols-2">
              {ownersAsk().map((item) => (
                <div
                  key={item.question}
                  className="rounded border border-white/5 bg-[rgba(17,17,17,0.5)] p-6"
                >
                  <dt className="text-sm font-medium text-fg">
                    {item.question}
                  </dt>
                  <dd className="mt-2 text-sm leading-relaxed text-fg-secondary">
                    {item.answer}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {/* ── PACKAGES ── */}
      <section className="border-t border-white/5 py-24 md:py-32">
        <div className="mx-auto max-w-[1280px] px-6 md:px-12">
          <p className="text-[10px] uppercase tracking-[0.3em] text-crimson-text">
            Packages
          </p>
          <h2 className="mt-4 font-display text-[clamp(28px,5vw,48px)] font-light tracking-tight text-fg">
            Everything your rental needs.{" "}
            <span className="text-fg-secondary">One shoot.</span>
          </h2>

          <TravelNote className="mt-6" />

          <div className="mt-16 grid gap-6 md:grid-cols-3">
            {packages.map((pkg) => (
              <PackageCard key={pkg.name} pkg={pkg} vertical="airbnb-rentals" />
            ))}
          </div>

          <div className="mt-12">
            <GuaranteeBadge guarantee={guarantee} />
          </div>
        </div>
      </section>

      {/* ── À LA CARTE ── */}
      <AddOnsGrid addOns={addOns} vertical="airbnb-rentals" />

      {/* ── WHY A&B ── */}
      <section className="border-t border-white/5 py-24 md:py-32">
        <div className="mx-auto max-w-[1280px] px-6 md:px-12">
          <p className="text-[10px] uppercase tracking-[0.3em] text-crimson-text">
            Why Avery & Bryant
          </p>
          <h2 className="mt-4 font-display text-[clamp(28px,5vw,48px)] font-light tracking-tight text-fg">
            Your listing is your storefront.{" "}
            <span className="text-fg-secondary">Make it count.</span>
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
            Serving Arkansas short-term rental hosts.
          </p>
        </div>
      </section>

      {/* ── FAQ ── */}
      <FaqSection faqs={faqs} />

      <ConsultCTA
        interest="airbnb-rentals"
        headline="Running multiple rentals or a whole portfolio?"
        subhead="One property is easy, ten is a content program. Free 30-min call to talk batch shoots, seasonal refreshes, and recurring rates."
      />

      {/* ── CTA ── */}
      <section className="border-t border-white/5">
        <div className="mx-auto max-w-[1280px] px-6 py-24 text-center md:px-12 md:py-32">
          <p className="text-[10px] uppercase tracking-[0.3em] text-crimson-text">
            Get Started
          </p>
          <h2 className="mt-4 font-display text-[clamp(28px,5vw,48px)] font-light tracking-tight text-fg">
            Ready to fill your calendar?
          </h2>
          <p className="mx-auto mt-4 max-w-lg text-base leading-relaxed text-fg-secondary md:text-lg">
            Book a shoot in under 2 minutes. Photos, drone and reels built for
            the way guests compare listings.
          </p>
          <div className="mt-10">
            <OrderLink
              vertical="airbnb-rentals"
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
