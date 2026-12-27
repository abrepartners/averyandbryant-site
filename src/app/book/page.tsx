import Link from "next/link";
import { DEPOSIT_COPY, SELF_STORAGE_FORM_URL, ZILLOW_SHOWCASE_FORM_URL, callPath } from "@/lib/booking-paths";
export const metadata = {
  title: "Choose Your Booking | Avery & Bryant",
  description: "Choose listing media, commercial, multifamily, builder, for sale by owner or Zillow media in Central Arkansas.",
  alternates: { canonical: "/book" },
  openGraph: { title: "Choose Your Booking | Avery & Bryant", description: "Find the right media booking path in Central Arkansas.", url: "/book" },
};
const choices = [
  { id: "home", name: "A home for sale", help: "Real estate listing media, with prices by home size.", href: "/book/home" },
  { id: "commercial", name: "A commercial property", help: "Commercial work is quoted on a short call.", href: "/call/commercial" },
  { id: "multifamily", name: "Apartments or a multifamily community", help: "Plan your community media on a free 20 minute call.", href: "/call/multifamily" },
  { id: "builders", name: "New construction for a builder", help: "Plan your builder media on a free 20 minute call.", href: "/call/builders" },
  { id: "fsbo", name: "Selling your own home (FSBO)", help: "Photos and a floor plan for a home you sell yourself, with a free value calculator.", href: "/fsbo" },
  { id: "zillow", name: "Zillow Showcase media", help: "Photography, a Zillow 3D Home tour and an interactive floor plan.", href: ZILLOW_SHOWCASE_FORM_URL ?? "/order/real-estate?package=Zillow%20Showcase%20media&price=%24249.99" },
  { id: "other", name: "Something else", help: "Rentals, headshots, branding or not sure: start with a general consult.", href: "/call/consult" },
];
export default async function BookPage({ searchParams }: { searchParams: Promise<{ path?: string; package?: string; price?: string }> }) {
  const query = await searchParams;
  const chosen = choices.find((choice) => choice.id === query.path);
  return <section className="py-24 md:py-32"><div className="mx-auto max-w-[800px] px-6 md:px-12">
    <h1 className="font-display text-4xl font-light text-fg">{chosen ? "Is the property in Central Arkansas?" : "What do you need?"}</h1>
    <p className="mt-6 text-fg-secondary">{chosen ? "We serve Central Arkansas, including Little Rock, Benton, Conway and Hot Springs." : "Choose your service, then confirm the location."}</p>
    {chosen ? <div className="mt-10 space-y-6 rounded border border-white/10 p-6">
      <h2 className="text-xl text-fg">{chosen.name}</h2><p>{chosen.help}</p>
      {query.package ? <p>You picked {query.package}{query.price ? `, ${query.price}` : ""}. Choose it on the next screen.</p> : null}
      {chosen.id === "zillow" && !ZILLOW_SHOWCASE_FORM_URL ? <>
        <p>Zillow Showcase is booked with a quick call today. We confirm Showcase availability for your listing, then place the order for you.</p>
        <Link className="inline-flex min-h-[44px] items-center rounded bg-crimson px-6 py-3 text-white" href={callPath("consult")}>Book a free call</Link>
      </> : <Link className="inline-flex min-h-[44px] items-center rounded bg-crimson px-6 py-3 text-white" href={chosen.href + (chosen.id === "home" && query.package ? `?package=${encodeURIComponent(query.package)}&price=${encodeURIComponent(query.price ?? "")}` : "")}>Yes, continue</Link>}
      <p><Link className="inline-flex min-h-[44px] items-center underline" href="/call/consult">Outside Central Arkansas? Ask us first</Link></p>
      <Link className="inline-flex min-h-[44px] items-center underline" href="/book">Choose another service</Link>
    </div> : <div className="mt-10 divide-y divide-white/10">{choices.map((choice) => <div key={choice.id} className="py-5">
      <Link className="block min-h-[44px] py-3 text-fg hover:text-crimson" href={`/book?path=${choice.id}`}><h2 className="text-xl">{choice.name}</h2><p className="mt-2 text-sm text-fg-secondary">{choice.help}</p></Link>
      {choice.id === "commercial" ? <Link className="inline-flex min-h-[44px] items-center text-sm underline" href={SELF_STORAGE_FORM_URL ?? "/book/self-storage"}>Self storage facility? Book a set package</Link> : null}
    </div>)}</div>}
    <p className="mt-10 text-sm text-fg-secondary">{DEPOSIT_COPY}</p>
    <p className="mt-4 text-sm text-fg-secondary">Listing photos delivered within 24 hours. 12521 Kanis Road, Little Rock, AR 72211.</p>
  </div></section>;
}
