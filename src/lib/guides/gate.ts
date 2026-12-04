import type { Guide } from "./types";

/**
 * Drafts never exist on the production site (owner ruling, Dec 1): their
 * routes 404 there and they stay out of the sitemap, /guides and /llms.txt.
 * On preview and local builds they render with the draft bar so work can
 * continue. The signal is Vercel's own VERCEL_ENV.
 */
export function isProduction(env: string | undefined = process.env.VERCEL_ENV): boolean {
  return env === "production";
}

/** Guides that may render as pages in this environment. */
export function routableGuides(all: Guide[], env?: string): Guide[] {
  return isProduction(env ?? process.env.VERCEL_ENV)
    ? all.filter((g) => g.status === "published")
    : all;
}
