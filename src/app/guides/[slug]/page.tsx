import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GuideArticle } from "@/components/guide-article";
import { guideBySlug, routable } from "@/lib/guides";

export const dynamicParams = false;

export function generateStaticParams() {
  // Drafts are not generated in production, so their URLs 404 there.
  return routable().map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const g = guideBySlug(slug);
  if (!g) return {};
  const title = `${g.metaTitle} | Avery & Bryant`;
  return {
    title,
    description: g.description,
    alternates: { canonical: `/guides/${g.slug}` },
    // Drafts are reachable by link for review but never indexed.
    robots: g.status === "draft" ? { index: false, follow: false } : undefined,
    openGraph: {
      type: "article",
      title,
      description: g.description,
      url: `/guides/${g.slug}`,
      siteName: "Avery & Bryant",
      publishedTime: g.datePublished,
      modifiedTime: g.dateModified,
    },
  };
}

export default async function GuidePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const g = guideBySlug(slug);
  if (!g) notFound();
  return <GuideArticle guide={g} />;
}
