/**
 * Guide content model. One guide = one file in this folder exporting a Guide,
 * plus one line in ./index.ts. Rendering, structured data, the sitemap, the
 * /guides index and /llms.txt all read from GUIDES.
 *
 * Rules every guide follows (owner, 2026-12-01):
 * - Only facts with an entry in ./sources.ts. Every block that carries a
 *   figure lists its source ids in `cites`; the page shows them as [n] links
 *   to the Sources list.
 * - Each section's `question` is a visible H2 and `answer` is the visible
 *   direct answer under it. FAQPage JSON-LD is built from these same strings,
 *   so the markup always matches the page.
 * - `status: "draft"` renders a "Draft: steps being verified" bar, sets
 *   noindex, and keeps the guide out of the sitemap, /guides and /llms.txt.
 */

export type SourceId = string;

export type Source = {
  title: string;
  publisher: string;
  url: string;
  /** ISO date we read the page. */
  read: string;
  /** Publication or update date printed on the source, when it has one. */
  dated?: string;
  /** Anything a reader should know about how the source was read. */
  note?: string;
};

export type Block =
  | { kind: "p"; text: string; cites?: SourceId[] }
  | { kind: "list"; items: string[]; cites?: SourceId[] }
  | { kind: "steps"; items: string[]; cites?: SourceId[] }
  | {
      kind: "table";
      caption: string;
      head: string[];
      rows: { cells: string[]; cites: SourceId[] }[];
      cites?: SourceId[];
    }
  | { kind: "note"; text: string; cites?: SourceId[] }
  | { kind: "link"; label: string; href: string };

export type Section = {
  id: string;
  /** The H2, written as the seller's question. */
  question: string;
  /** The direct answer shown first under the H2. Plain text. */
  answer: string;
  cites: SourceId[];
  blocks?: Block[];
};

export type Guide = {
  slug: string;
  status: "published" | "draft";
  /** The seller's question; used as the H1 and the Article headline. */
  title: string;
  /** Shorter title for the browser tab and search results. */
  metaTitle: string;
  description: string;
  /** Two or three sentences that answer the title directly. */
  intro: { text: string; cites: SourceId[] }[];
  datePublished: string;
  dateModified: string;
  /** Shown as "Last checked". */
  lastChecked: string;
  sections: Section[];
  /** Optional guide-specific lead for the "Where professional media helps" section. */
  mediaLead?: { text: string; cites: SourceId[] };
  /** One plain line describing the guide, used in /llms.txt and the index. */
  llmsLine: string;
};
