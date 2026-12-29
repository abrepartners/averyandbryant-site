import type { Metadata } from "next";
import { DEPOSIT_COPY } from "@/lib/booking-paths";
import { Eyebrow } from "@/components/eyebrow";
import { BookingSteps } from "@/components/booking-steps";
import { getLiveProducts, bookingPrices } from "@/lib/live-prices";
import { realEstatePricing } from "@/lib/pricing";
import { packageBuildsOn } from "@/lib/booking-rules";
import { serviceSamples, type SampleServiceKey } from "@/lib/service-samples";

// Home listings: size first, live prices, then the Aryeo form pre-filled.
export const metadata: Metadata = {
  title: "Book a Listing Shoot | Avery & Bryant",
  description:
    "Enter the home's size, see your exact price, and book your listing shoot.",
  alternates: { canonical: "/book/home" },
  openGraph: { title: "Book a Listing Shoot | Avery & Bryant", description: "See listing media prices and book in Central Arkansas.", url: "/book/home" },
};

export const revalidate = 600;

export default async function BookHomePage({ searchParams }: { searchParams: Promise<{ package?: string; price?: string }> }) {
  const selected = await searchParams;
  const live = await getLiveProducts();

  const prices = bookingPrices(live);
  const packages = prices.packages.map((pkg) => ({
    ...pkg,
    buildsOn: packageBuildsOn(pkg.name, realEstatePricing),
    inclusions: realEstatePricing.packages.find((p) => p.name === pkg.name)?.keyInclusions ?? [],
  }));
  const singles = prices.singles.map((service) => ({
    ...service,
    ...serviceSamples[service.key as SampleServiceKey],
  }));

  return (
    <section className="relative pb-8 pt-24 md:py-28">
      <div className="mx-auto max-w-[672px] px-4">
        <Eyebrow>Book a listing shoot</Eyebrow>
        <div className="mt-4">
          {packages.length > 0 || singles.length > 0 ? (
            <BookingSteps prices={{ packages, singles, addons: prices.addons }} initialPackage={selected.package} />
          ) : (
            <div className="rounded-lg border border-white/5 bg-card p-8 text-fg-secondary">
            <p>
              Live prices are not loading right now. Call{" "}
              <a href="tel:+15015022925" className="text-fg-strong hover:text-crimson">
                (501) 502-2925
              </a>{" "}
              and we&apos;ll book it with you.
            </p>
            <p className="mt-4 text-sm">{DEPOSIT_COPY}</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
