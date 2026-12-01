import type { Guide } from "./types";
import { routableGuides } from "./gate";
import { flatFeeMlsArkansas } from "./flat-fee-mls-arkansas";
import { priceHomeComparableSales } from "./price-home-comparable-sales";
import { listFsboOnZillow } from "./list-fsbo-on-zillow";
import { marketFsboFacebookNextdoor } from "./market-fsbo-facebook-nextdoor";

export type { Guide, Section, Block, Source } from "./types";
export { SOURCES } from "./sources";

/** Every guide. Adding one: write its file in this folder and add it here. */
export const GUIDES: Guide[] = [
  flatFeeMlsArkansas,
  priceHomeComparableSales,
  listFsboOnZillow,
  marketFsboFacebookNextdoor,
];

/** Guides that are indexed, listed on /guides, in the sitemap and in /llms.txt. */
export const PUBLISHED_GUIDES = GUIDES.filter((g) => g.status === "published");

/** Pages that exist in this environment: drafts are left out in production. */
export function routable(env?: string): Guide[] {
  return routableGuides(GUIDES, env);
}

export function guideBySlug(slug: string, env?: string): Guide | undefined {
  return routable(env).find((g) => g.slug === slug);
}

/** Source ids in the order they are first cited on the page. */
export function citedSourceIds(g: Guide): string[] {
  const seen: string[] = [];
  const add = (ids?: string[]) =>
    ids?.forEach((id) => {
      if (!seen.includes(id)) seen.push(id);
    });
  g.intro.forEach((i) => add(i.cites));
  g.sections.forEach((s) => {
    add(s.cites);
    s.blocks?.forEach((b) => {
      if ("cites" in b) add(b.cites);
      if (b.kind === "table") b.rows.forEach((r) => add(r.cites));
    });
  });
  add(g.mediaLead?.cites);
  add(["ab-fsbo"]); // the "Where professional media helps" facts
  return seen;
}
