import type { GalleryItem } from "@/components/gallery-grid";

const streetType = /^(?:road|rd|drive|dr|street|st|lane|ln|court|ct|cove|cv|circle|cir|boulevard|blvd|avenue|ave|place|pl|trail|trl|bend|bnd)$/;

function normalizeText(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9\s]/g, "").trim().replace(/\s+/g, " ");
}

export function normalizeStreet(value: string): string {
  let street = value.toLowerCase().trim().replace(/\s+/g, " ");
  street = street.replace(/\s+(?:(?:apt|apartment|unit|suite|ste)\.?\s*#?\s*|#\s*)[\w/-]+$/, "");
  // Some source addresses omit the unit label, for example "4 N Cres Dr 20-B".
  street = street.replace(/^(\d[\w/-]*\s+.*[a-z])\s+\d[\w/-]*$/, (full: string, address: string) =>
    /\b(?:county|highway|hwy|route|rte)$/.test(address) ? full : address,
  );
  const words = normalizeText(street).split(" ");
  const minimum = /^\d/.test(words[0]) ? 2 : 1;
  while (words.length > minimum && streetType.test(words[words.length - 1])) words.pop();
  return words.join(" ");
}

export function browseItems(items: GalleryItem[]): GalleryItem[] {
  const entries = items.map((item) => {
    const street = normalizeStreet(item.street);
    return {
      item,
      home: street ? JSON.stringify([street, normalizeText(item.city)]) : "",
      street: street.replace(/^\d+[a-z]?\s+/, ""),
    };
  });
  const homes = new Map<string, (typeof entries)[number]>();
  for (const entry of entries) {
    if (!entry.home) continue;
    const previous = homes.get(entry.home);
    if (!previous || entry.item.count > previous.item.count) homes.set(entry.home, entry);
  }

  const streets = new Map<string, number>();
  const result = entries.filter((entry) => {
    if (!entry.home) return true;
    if (homes.get(entry.home) !== entry) return false;
    const key = JSON.stringify([entry.item.cat, entry.street]);
    const count = streets.get(key) ?? 0;
    if (count >= 2) return false;
    streets.set(key, count + 1);
    return true;
  });

  let index = 1;
  while (index < result.length) {
    const entry = result[index];
    if (!entry.street || entry.street !== result[index - 1].street || index === result.length - 1) {
      index += 1;
      continue;
    }
    result.splice(index, 1);
    let later = index + 1;
    while (
      later < result.length &&
      (result[later - 1].street === entry.street || result[later].street === entry.street)
    ) {
      later += 1;
    }
    result.splice(later, 0, entry);
    if (later === result.length - 1 && result[later - 1].street === entry.street) index += 1;
  }
  return result.map((entry) => entry.item);
}

export type GalleryRank = { scores: Record<string, number>; hidden: string[] };

/** Drops hidden homes and puts the strongest first; unscored homes sit mid-list. */
export function rankItems(items: GalleryItem[], rank: GalleryRank): GalleryItem[] {
  const hidden = new Set(rank.hidden);
  const score = (item: GalleryItem) => rank.scores[item.id] ?? 3;
  return items
    .filter((item) => !hidden.has(item.id))
    .map((item, index) => ({ item, index }))
    .sort((a, b) => score(b.item) - score(a.item) || a.index - b.index)
    .map((entry) => entry.item);
}
