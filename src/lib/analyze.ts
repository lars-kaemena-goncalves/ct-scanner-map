// Pure text analysis used by the scraper. Kept free of I/O so it can be unit tested.
import { createHash } from "node:crypto";
import type { ScrapeSignals, Tri } from "./types";

export const CT_KEYWORDS = [
  "CT-Scanner",
  "CT Scanner",
  "CT-Technologie",
  "Computertomograph",
  "computed tomography",
  "next-generation security",
  "next generation security",
];

/**
 * Matches "2 Liter", "2 Litern", "zwei Liter", "2-Liter", "2 l", "two litres", "2.000 ml" and similar.
 * Official pages often spell the number out, e.g. Munich: "bis zu zwei Liter pro Einzelbehältnis".
 */
const LIQUIDS_2L = /\b(?:(?:2|zwei|two)[\s-]?(?:l|lt|liter|litern|litre|litres|liters)\b|2[.,]?000\s?ml)/gi;
const LIQUIDS_100ML = /\b100\s?ml\b/gi;

/** Collapses whitespace so cosmetic markup changes do not count as content changes. */
export function normalizeText(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

export function hashText(text: string): string {
  return createHash("sha256").update(normalizeText(text)).digest("hex");
}

export function countOccurrences(text: string, needle: string): number {
  const hay = text.toLowerCase();
  const n = needle.toLowerCase();
  let count = 0;
  let i = hay.indexOf(n);
  while (i !== -1) {
    count++;
    i = hay.indexOf(n, i + n.length);
  }
  return count;
}

export function analyzeText(raw: string): ScrapeSignals {
  const text = normalizeText(raw);
  const ctMentions: Record<string, number> = {};
  for (const word of CT_KEYWORDS) {
    const c = countOccurrences(text, word);
    if (c > 0) ctMentions[word] = c;
  }
  return {
    ctMentions,
    liquids2l: (text.match(LIQUIDS_2L) ?? []).length,
    liquids100ml: (text.match(LIQUIDS_100ML) ?? []).length,
    textLength: text.length,
  };
}

/**
 * Compares what the page says with what we currently publish and returns
 * human-readable reasons why someone should look at it. The scraper never
 * changes published data itself, it only raises flags.
 */
export function reviewReasons(
  signals: ScrapeSignals,
  published: { ct: Tri[]; liquids: Tri[] },
  changed: boolean,
): string[] {
  const reasons: string[] = [];
  const ctOnPage = Object.keys(signals.ctMentions).length > 0;
  const publishedCt = published.ct.includes("yes");
  const publishedLiquids = published.liquids.includes("yes");

  if (changed) reasons.push("Page content changed since the last run.");
  if (ctOnPage && !publishedCt) reasons.push("Page mentions CT scanners, but no checkpoint is marked as CT.");
  if (signals.liquids2l > 0 && !publishedLiquids)
    reasons.push("Page mentions a 2 litre allowance, but no checkpoint has the liquid limit lifted.");
  if (publishedLiquids && signals.liquids2l === 0 && signals.liquids100ml > 0)
    reasons.push("We publish lifted liquid limits, but the page only mentions 100 ml.");
  if (signals.textLength < 200) reasons.push("Extracted text is very short. The selector may be broken.");
  return reasons;
}
