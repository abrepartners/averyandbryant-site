import Link from "next/link";
import { SELF_STORAGE_FORM_URL } from "@/lib/booking-paths";
export const metadata = { title: "Self Storage Media | Avery & Bryant", description: "Self storage photography packages in Central Arkansas.", alternates: { canonical: "/book/self-storage" }, openGraph: { title: "Self Storage Media | Avery & Bryant", description: "Self storage media packages in Central Arkansas.", url: "/book/self-storage" } };
export default function SelfStoragePage() {
  return <section className="mx-auto max-w-3xl px-6 py-32"><h1 className="font-display text-4xl">Self storage media</h1><p className="mt-6">Storage Essentials $395, Showcase $695, Lease-Up $995.</p><p className="mt-6">{SELF_STORAGE_FORM_URL ? "Choose your set package on the order form." : "The online order link is being confirmed. Book a commercial call to arrange your set package."}</p><Link className="mt-6 inline-flex min-h-[44px] items-center bg-crimson px-6 py-3 text-white" href={SELF_STORAGE_FORM_URL ?? "/call/commercial"}>{SELF_STORAGE_FORM_URL ? "Book a set package" : "Book a free call"}</Link></section>;
}
