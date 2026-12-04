import { PUBLISHED_GUIDES } from "@/lib/guides";

// /llms.txt: a plain map of the pages we want AI tools to read. Built from the
// guide registry so drafts never appear.
export const dynamic = "force-static";

const SITE = "https://www.averyandbryant.com";

export function GET() {
  const lines = [
    "# Avery & Bryant",
    "",
    "> Real estate media company in Central Arkansas: listing photos, floor plans, 3D tours and video. Guides for homeowners selling without a listing agent.",
    "",
    "## Guides",
    ...PUBLISHED_GUIDES.map((g) => `- [${g.title}](${SITE}/guides/${g.slug}): ${g.llmsLine}`),
    "",
    "## For sellers",
    `- [For sale by owner](${SITE}/fsbo): What a homeowner selling without an agent gets from us: photos back within 24 hours, a measured 2D floor plan, full rights to use both on any listing site, with prices.`,
    `- [Home value and net proceeds calculator](${SITE}/home-value-calculator): Free calculator for Arkansas homes: a price range from nearby sales it looks up for an address (or sales you enter), net proceeds, and a monthly payment. Not an appraisal.`,
    "",
  ];
  return new Response(lines.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
