import type { Metadata } from "next";
import { DEPOSIT_COPY, bookingPath } from "@/lib/booking-paths";
import { redirect } from "next/navigation";
import { notFound } from "next/navigation";
import { ORDER_FORMS, type Vertical } from "@/lib/order-forms";
import { OrderForm } from "@/components/order-form";

const VERTICAL_META: Record<
  Vertical,
  { heading: string; tag: string; description: string }
> = {
  "real-estate": {
    heading: "Start your real estate shoot.",
    tag: "Real Estate Media",
    description:
      "Tell us where and who. We'll line up the shoot and send a confirmation.",
  },
  builders: {
    heading: "Book your builder shoot.",
    tag: "Builder & Construction Media",
    description:
      "Progress docs, model homes, or marketing launch. Let's get it scheduled.",
  },
  "airbnb-rentals": {
    heading: "Book your rental shoot.",
    tag: "Airbnb / Rentals Media",
    description:
      "Photos, video, drone, and twilight media that fill your calendar.",
  },
  "lot-land": {
    heading: "Book your land aerial.",
    tag: "Lot & Land Media",
    description:
      "Drone boundaries, proximity context, and development visuals.",
  },
  "multi-family": {
    heading: "Book your property shoot.",
    tag: "Multi-Family Media",
    description:
      "Model units, amenities, aerials, and leasing-ready media for your complex.",
  },
};

export function generateStaticParams() {
  return (Object.keys(ORDER_FORMS) as Vertical[]).map((vertical) => ({
    vertical,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ vertical: string }>;
}): Promise<Metadata> {
  const { vertical } = await params;
  if (!(vertical in ORDER_FORMS)) return {};
  const meta = VERTICAL_META[vertical as Vertical];
  return {
    title: `${meta.tag}: Book a Shoot | Avery & Bryant`,
    description: meta.description,
    alternates: { canonical: `/order/${vertical}` },
    openGraph: { title: `${meta.tag}: Book a Shoot | Avery & Bryant`, description: meta.description, url: `/order/${vertical}` },
  };
}

export default async function OrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ vertical: string }>;
  searchParams: Promise<{ package?: string; price?: string }>;
}) {
  const { vertical } = await params;
  if (!(vertical in ORDER_FORMS)) notFound();
  const selected = await searchParams;
  const v = vertical as Vertical;
  if (v === "multi-family" || v === "builders") redirect(bookingPath(v));
  const meta = VERTICAL_META[v];

  return (
    <section className="relative py-24 md:py-32">
      <div className="relative mx-auto max-w-[720px] px-6 md:px-12">
        <p className="text-[10px] uppercase tracking-[0.3em] text-crimson-text">
          {meta.tag}
        </p>
        <h1 className="mt-4 font-display text-[clamp(28px,5vw,48px)] font-light tracking-tight text-fg">
          {meta.heading}
        </h1>
        <p className="mt-4 text-base leading-relaxed text-fg-secondary">
          {meta.description}
        </p>
        {selected.package ? <p className="mt-6">You picked {selected.package}{selected.price ? `, ${selected.price}` : ""}. Choose it on the next screen.</p> : null}
        <p className="mt-6">{DEPOSIT_COPY}</p>
        <div className="mt-12">
          <OrderForm vertical={v} />
        </div>
        <p className="mt-6 text-xs text-fg-secondary">
          Final pricing, scheduling, and payment happen on the next step.
        </p>
      </div>
    </section>
  );
}
