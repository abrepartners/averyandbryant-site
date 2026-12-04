import Link from "next/link";
import { Eyebrow } from "@/components/eyebrow";
import { SOURCES, citedSourceIds, type Block, type Guide } from "@/lib/guides";

/**
 * Renders one guide. Layout for AI citation: the question as H1, a direct
 * answer first, question H2s with a short answer under each, numbered steps,
 * cost tables, and a numbered Sources list every figure links into.
 *
 * Test hooks: [data-faq-q] and [data-faq-a] hold the exact strings used in
 * the FAQPage JSON-LD; [data-cites] marks every element that carries a
 * sourced figure; [data-meta] marks page furniture (dates, breadcrumbs).
 */

const SITE = "https://www.averyandbryant.com";

export const MEDIA_FACTS = [
  "Photos back within 24 hours, in MLS size and full resolution.",
  "Full rights to use your photos and floor plan on any listing site. If you list with an agent later, forward them your delivery link; there is nothing to pay again.",
  "A 2D floor plan we measure ourselves by phone-based mapping, about 95 to 98 percent accurate, in three versions. It is a marketing floor plan, not a survey or appraisal measurement.",
  "Your listing gets its own property web page with an inquiry form.",
  "A free calculator to price your home from recent sales and see what you would walk away with.",
];

export const AUTHORITY_LINE =
  "We shoot listing media for more than 400 agents in Central Arkansas.";

export const NOT_ADVICE =
  "This guide is general information, not legal, tax or real estate advice.";

export const NOT_AFFILIATED =
  "Avery & Bryant is an independent media company and is not affiliated with or endorsed by Zillow, Realtor.com, Facebook or Nextdoor.";

function Cites({ ids, order }: { ids?: string[]; order: string[] }) {
  if (!ids || ids.length === 0) return null;
  return (
    <sup className="ml-1 whitespace-nowrap text-[11px] font-normal">
      {[...ids].sort((x, y) => order.indexOf(x) - order.indexOf(y)).map((id) => (
        <a
          key={id}
          href={`#src-${id}`}
          className="ml-0.5 text-crimson-text no-underline hover:text-white"
          aria-label={`Source: ${SOURCES[id]?.publisher ?? id}`}
        >
          [{order.indexOf(id) + 1}]
        </a>
      ))}
    </sup>
  );
}

function BlockView({ block, order }: { block: Block; order: string[] }) {
  const cites = "cites" in block ? block.cites : undefined;
  const dataCites = cites?.join(" ") || undefined;
  switch (block.kind) {
    case "p":
      return (
        <p data-cites={dataCites} className="mt-4 text-base leading-relaxed text-fg-secondary">
          {block.text}
          <Cites ids={cites} order={order} />
        </p>
      );
    case "note":
      return (
        <p
          data-cites={dataCites}
          className="mt-6 rounded border border-white/10 bg-[rgba(17,17,17,0.5)] p-4 text-sm leading-relaxed text-fg-strong md:p-5"
        >
          {block.text}
          <Cites ids={cites} order={order} />
        </p>
      );
    case "list":
      return (
        <div data-cites={dataCites} className="mt-4">
          <ul className="list-disc space-y-2 pl-5 text-base leading-relaxed text-fg-secondary">
            {block.items.map((i) => (
              <li key={i}>{i}</li>
            ))}
          </ul>
          <Cites ids={cites} order={order} />
        </div>
      );
    case "steps":
      return (
        <div data-cites={dataCites} className="mt-6">
          <ol className="space-y-3">
            {block.items.map((item, n) => (
              <li key={item} className="flex gap-4 text-base leading-relaxed text-fg-strong">
                <span
                  aria-hidden="true"
                  data-meta
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-crimson/40 font-mono text-xs text-fg"
                >
                  {n + 1}
                </span>
                <span className="pt-0.5">{item}</span>
              </li>
            ))}
          </ol>
          {cites && (
            <p className="mt-3 text-xs text-fg-secondary">
              Source
              <Cites ids={cites} order={order} />
            </p>
          )}
        </div>
      );
    case "table":
      // A real table from md up; stacked cards on a phone (same markup, so
      // the text exists once for readers and crawlers).
      return (
        <figure data-cites={dataCites} className="mt-6">
          <table className="block w-full border-collapse text-left text-sm md:table md:rounded md:border md:border-white/10">
            <caption className="block pb-3 text-left text-xs leading-relaxed text-fg-secondary md:table-caption md:caption-bottom md:px-4 md:py-3">
              {block.caption}
            </caption>
            <thead className="hidden md:table-header-group">
              <tr className="border-b border-white/10 bg-[rgba(17,17,17,0.6)]">
                {block.head.map((h) => (
                  <th key={h} scope="col" className="px-4 py-3 text-[10px] font-medium uppercase tracking-[0.2em] text-fg-strong">
                    {h}
                  </th>
                ))}
                <th scope="col" className="px-4 py-3 text-[10px] font-medium uppercase tracking-[0.2em] text-fg-strong">
                  Source
                </th>
              </tr>
            </thead>
            <tbody className="block space-y-3 md:table-row-group md:space-y-0">
              {block.rows.map((r) => (
                <tr
                  key={r.cells[0]}
                  data-cites={r.cites.join(" ")}
                  className="block rounded border border-white/10 p-4 align-top md:table-row md:rounded-none md:border-0 md:border-b md:border-white/5 md:p-0"
                >
                  {r.cells.map((c, i) =>
                    i === 0 ? (
                      <th key={i} scope="row" className="block pb-2 font-medium text-fg md:table-cell md:px-4 md:py-3 md:font-normal">
                        {c}
                      </th>
                    ) : (
                      <td
                        key={i}
                        className={`flex gap-3 py-1 md:table-cell md:px-4 md:py-3 ${i < 3 ? "tabular-nums text-fg-strong md:whitespace-nowrap" : "text-fg-secondary"}`}
                      >
                        <span className="w-28 shrink-0 text-[10px] uppercase tracking-[0.15em] text-fg-secondary md:hidden">
                          {block.head[i]}
                        </span>
                        <span>{c}</span>
                      </td>
                    ),
                  )}
                  <td className="block pt-1 md:table-cell md:px-4 md:py-3">
                    <Cites ids={r.cites} order={order} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </figure>
      );
    case "link":
      return (
        <p className="mt-6">
          <Link
            href={block.href}
            className="inline-flex min-h-[44px] items-center justify-center rounded bg-crimson px-8 py-3.5 text-[11px] uppercase tracking-[0.2em] text-white transition-all hover:bg-crimson-dark hover:shadow-[0_8px_32px_rgba(196,18,48,0.25)]"
          >
            {block.label}
          </Link>
        </p>
      );
  }
}

export function guideJsonLd(g: Guide) {
  const url = `${SITE}/guides/${g.slug}`;
  const org = {
    "@type": "Organization",
    name: "Avery & Bryant",
    url: SITE,
    logo: `${SITE}/images/brand/AB_Icon_Primary.svg`,
  };
  return [
    {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: g.title,
      description: g.description,
      datePublished: g.datePublished,
      dateModified: g.dateModified,
      author: org,
      publisher: org,
      mainEntityOfPage: url,
      url,
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: g.sections.map((s) => ({
        "@type": "Question",
        name: s.question,
        acceptedAnswer: { "@type": "Answer", text: s.answer },
      })),
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: SITE },
        { "@type": "ListItem", position: 2, name: "Guides", item: `${SITE}/guides` },
        { "@type": "ListItem", position: 3, name: g.title, item: url },
      ],
    },
  ];
}

export function GuideArticle({ guide: g }: { guide: Guide }) {
  const order = citedSourceIds(g);
  const draft = g.status === "draft";

  return (
    <article>
      {guideJsonLd(g).map((ld, i) => (
        <script
          key={i}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }}
        />
      ))}

      <header className="border-b border-white/5 py-16 md:py-24">
        <div className="mx-auto max-w-[1280px] px-6 md:px-12">
          {draft && (
            <div
              role="status"
              data-draft-bar
              className="mb-8 rounded border border-amber-400/40 bg-amber-300/10 px-4 py-3 text-[11px] uppercase tracking-[0.2em] text-amber-200"
            >
              Draft: steps being verified
            </div>
          )}
          <nav aria-label="Breadcrumb" data-meta className="text-xs text-fg-secondary">
            <ol className="flex flex-wrap items-center gap-2">
              <li>
                <Link href="/" className="hover:text-white">Home</Link>
              </li>
              <li aria-hidden="true">/</li>
              <li>
                <Link href="/guides" className="hover:text-white">Guides</Link>
              </li>
            </ol>
          </nav>
          <div className="mt-8">
            <Eyebrow>Selling it yourself</Eyebrow>
          </div>
          <h1 className="mt-6 max-w-4xl font-display text-[clamp(30px,5vw,56px)] font-extralight leading-[1.08] tracking-tight text-fg">
            {g.title}
          </h1>
          <div className="mt-8 max-w-3xl space-y-4" data-guide-intro>
            {g.intro.map((s) => (
              <p
                key={s.text}
                data-cites={s.cites.join(" ")}
                className="text-lg leading-relaxed text-fg-strong md:text-xl"
              >
                {s.text}
                <Cites ids={s.cites} order={order} />
              </p>
            ))}
          </div>
          <p data-meta className="mt-8 text-xs uppercase tracking-[0.2em] text-fg-secondary">
            Last checked <time dateTime={g.dateModified}>{g.lastChecked}</time>
          </p>
        </div>
      </header>

      <div className="mx-auto max-w-[1280px] px-6 md:px-12">
        <div className="max-w-3xl">
          <nav aria-label="In this guide" className="border-b border-white/5 py-10">
            <p className="text-[10px] uppercase tracking-[0.3em] text-crimson-text">In this guide</p>
            <ul className="mt-4 space-y-2 text-sm">
              {g.sections.map((s) => (
                <li key={s.id}>
                  <a href={`#${s.id}`} className="text-fg-strong underline-offset-4 hover:text-white hover:underline">
                    {s.question}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          {g.sections.map((s) => (
            <section key={s.id} id={s.id} className="scroll-mt-24 border-b border-white/5 py-12">
              <h2 data-faq-q className="font-display text-[clamp(22px,3.2vw,32px)] font-light leading-snug tracking-tight text-fg">
                {s.question}
              </h2>
              <p data-cites={s.cites.join(" ")} className="mt-4 text-base leading-relaxed text-fg-strong md:text-lg">
                <span data-faq-a>{s.answer}</span>
                <Cites ids={s.cites} order={order} />
              </p>
              {s.blocks?.map((b, i) => (
                <BlockView key={i} block={b} order={order} />
              ))}
            </section>
          ))}

          <section id="media" className="scroll-mt-24 border-b border-white/5 py-12">
            <p className="text-[10px] uppercase tracking-[0.3em] text-crimson-text">Avery &amp; Bryant</p>
            <h2 className="mt-3 font-display text-[clamp(22px,3.2vw,32px)] font-light leading-snug tracking-tight text-fg">
              Where professional media helps
            </h2>
            {g.mediaLead && (
              <p data-cites={g.mediaLead.cites.join(" ")} className="mt-4 text-base leading-relaxed text-fg-secondary">
                {g.mediaLead.text}
                <Cites ids={g.mediaLead.cites} order={order} />
              </p>
            )}
            <div data-cites="ab-fsbo" className="mt-6">
              <ul className="space-y-3">
                {MEDIA_FACTS.map((f) => (
                  <li key={f} className="flex gap-3 text-base leading-relaxed text-fg-strong">
                    <span aria-hidden="true" className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-crimson" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-sm text-fg-secondary">
                {AUTHORITY_LINE}
                <Cites ids={["ab-fsbo"]} order={order} />
              </p>
            </div>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <Link
                href="/fsbo"
                className="inline-flex min-h-[44px] items-center justify-center rounded bg-crimson px-8 py-3.5 text-[11px] uppercase tracking-[0.2em] text-white transition-all hover:bg-crimson-dark"
              >
                See what sellers get
              </Link>
              <Link
                href="/home-value-calculator"
                className="inline-flex min-h-[44px] items-center justify-center rounded border border-white/15 px-8 py-3.5 text-[11px] uppercase tracking-[0.2em] text-fg-strong transition-colors hover:border-white/30 hover:text-white"
              >
                Run your numbers
              </Link>
              <Link
                href="/get-started"
                className="inline-flex min-h-[44px] items-center justify-center rounded border border-white/15 px-8 py-3.5 text-[11px] uppercase tracking-[0.2em] text-fg-strong transition-colors hover:border-white/30 hover:text-white"
              >
                Need help? Use the service chooser
              </Link>
            </div>
          </section>

          <section id="sources" className="scroll-mt-24 py-12">
            <h2 className="font-display text-2xl font-light tracking-tight text-fg">Sources</h2>
            <ol className="mt-6 space-y-4 text-sm leading-relaxed text-fg-secondary">
              {order.map((id, i) => {
                const s = SOURCES[id];
                return (
                  <li key={id} id={`src-${id}`} className="scroll-mt-24">
                    <span className="mr-2 tabular-nums text-fg-strong">[{i + 1}]</span>
                    <a href={s.url} target="_blank" rel="noopener noreferrer" className="text-fg-strong underline underline-offset-2 hover:text-white">
                      {s.title}
                    </a>
                    {`, ${s.publisher}.`}
                    {s.dated ? ` ${s.dated}.` : ""}
                    {` Read ${formatDate(s.read)}.`}
                    {s.note ? ` ${s.note}` : ""}
                    <span className="block break-all text-xs text-fg-faint">{s.url}</span>
                  </li>
                );
              })}
            </ol>
            <p className="mt-10 text-xs leading-relaxed text-fg-secondary">{NOT_ADVICE}</p>
            <p className="mt-2 text-xs leading-relaxed text-fg-secondary">{NOT_AFFILIATED}</p>
          </section>
        </div>
      </div>
    </article>
  );
}

export function formatDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}
