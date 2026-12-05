// Fetching and extraction for the source scraper. See scripts/scrape.ts.
import * as cheerio from "cheerio";
import { analyzeText, hashText, normalizeText, reviewReasons } from "./analyze";
import type { ScrapeSignals, Tri } from "./types";

export type Source = { id: string; icao: string; url: string; selector: string };
export type Result = {
  sourceId: string;
  ok: boolean;
  httpStatus: number | null;
  textHash: string | null;
  changed: boolean | null;
  signals: ScrapeSignals | null;
  review: string[];
  error: string | null;
  /** The site refused automated access (401, 403, 429). Not a bug on our side, so it does not fail the run. */
  blocked: boolean;
};

const BLOCKED_STATUSES = new Set([401, 403, 429]);

const USER_AGENT = "ct-scanner-map/1.0 (+https://github.com/lars-kaemena-goncalves/ct-scanner-map)";
export const DELAY_MS = 3000;
const TIMEOUT_MS = 20000;


export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function fetchText(url: string): Promise<{ status: number; body: string }> {
  const res = await fetch(url, {
    headers: { "User-Agent": USER_AGENT, "Accept-Language": "de,en;q=0.8" },
    signal: AbortSignal.timeout(TIMEOUT_MS),
    redirect: "follow",
  });
  return { status: res.status, body: await res.text() };
}

/** Minimal robots.txt check for the "*" group. Unreachable robots.txt means allowed. */
async function isAllowed(url: string): Promise<boolean> {
  const u = new URL(url);
  try {
    const { status, body } = await fetchText(`${u.origin}/robots.txt`);
    if (status >= 400) return true;
    let applies = false;
    const disallowed: string[] = [];
    for (const line of body.split(/\r?\n/)) {
      const [key, ...rest] = line.split(":");
      const value = rest.join(":").trim();
      const k = key.trim().toLowerCase();
      if (k === "user-agent") applies = value === "*" || value.toLowerCase().startsWith("ct-scanner-map");
      else if (applies && k === "disallow" && value) disallowed.push(value);
    }
    return !disallowed.some((prefix) => u.pathname.startsWith(prefix));
  } catch {
    return true;
  }
}

export async function checkSource(source: Source, previousHash: string | null, published: { ct: Tri[]; liquids: Tri[] }): Promise<Result> {
  const base: Result = { sourceId: source.id, ok: false, httpStatus: null, textHash: null, changed: null, signals: null, review: [], error: null, blocked: false };
  try {
    if (!(await isAllowed(source.url))) return { ...base, error: "Disallowed by robots.txt" };
    const { status, body } = await fetchText(source.url);
    if (BLOCKED_STATUSES.has(status)) {
      return { ...base, httpStatus: status, blocked: true, error: `HTTP ${status}: the site blocks automated requests` };
    }
    if (status >= 400) return { ...base, httpStatus: status, error: `HTTP ${status}` };

    const $ = cheerio.load(body);
    $("script, style, noscript").remove();
    const matched = $(source.selector);
    if (matched.length === 0) {
      return { ...base, httpStatus: status, error: `Selector "${source.selector}" matched nothing. The page layout probably changed.` };
    }
    const text = normalizeText(matched.text());
    const signals = analyzeText(text);
    const textHash = hashText(text);
    const changed = previousHash !== null && previousHash !== textHash;
    return { ...base, ok: true, httpStatus: status, textHash, changed, signals, review: reviewReasons(signals, published, changed) };
  } catch (error) {
    return { ...base, error: describeError(error) };
  }
}


/** fetch() hides the real reason (DNS, TLS, timeout) in error.cause. */
function describeError(error: unknown): string {
  if (!(error instanceof Error)) return String(error);
  const cause = error.cause instanceof Error ? `: ${error.cause.message}` : "";
  return `${error.message}${cause}`;
}
