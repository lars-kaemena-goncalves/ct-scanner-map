// Helps pick a CSS selector for a new source. Usage: npm run inspect -- <url>
// Prints the smallest page sections that contain security related wording,
// so you can copy a stable selector into data/seed/sources.json.
import * as cheerio from "cheerio";
import type { Element } from "domhandler";
import { analyzeText } from "../src/lib/analyze";

const KEYWORDS = ["flüssigkeit", "handgepäck", "sicherheitskontrolle", "liquids", "security", "100 ml", "ct-scanner"];

function selectorFor($: cheerio.CheerioAPI, el: Element): string {
  const parts: string[] = [];
  let node: Element | null = el;
  while (node && node.type === "tag" && parts.length < 4) {
    const tag = node.tagName;
    const id = $(node).attr("id");
    if (id) {
      parts.unshift(`#${id}`);
      break;
    }
    const cls = ($(node).attr("class") ?? "").split(/\s+/).filter((c) => c && !/\d{3,}/.test(c))[0];
    parts.unshift(cls ? `${tag}.${cls}` : tag);
    node = node.parent as Element | null;
  }
  return parts.join(" > ");
}

async function main() {
  const url = process.argv[2];
  if (!url) throw new Error("Usage: npm run inspect -- <url>");
  const res = await fetch(url, { headers: { "User-Agent": "ct-scanner-map/1.0 (+https://github.com/lars-kaemena-goncalves/ct-scanner-map)" } });
  const html = await res.text();
  const $ = cheerio.load(html);
  $("script, style, noscript, svg").remove();
  console.log(`HTTP ${res.status} · ${html.length} bytes · title: ${$("title").text().trim()}`);

  const candidates: { sel: string; len: number; hits: number }[] = [];
  $("body *").each((_, el) => {
    if (el.type !== "tag") return;
    const text = $(el).text().replace(/\s+/g, " ").trim();
    if (text.length < 300) return;
    const lower = text.toLowerCase();
    const hits = KEYWORDS.filter((k) => lower.includes(k)).length;
    if (hits >= 2) candidates.push({ sel: selectorFor($, el), len: text.length, hits });
  });

  const seen = new Set<string>();
  const best = candidates
    .sort((a, b) => b.hits - a.hits || a.len - b.len)
    .filter((c) => !seen.has(c.sel) && seen.add(c.sel))
    .slice(0, 15);
  for (const c of best) {
    const n = $(c.sel).length;
    const s = n ? analyzeText($(c.sel).text()) : null;
    console.log(`${String(c.len).padStart(7)} chars · ${c.hits} keywords · matches ${n} · ${c.sel}` + (s ? ` · ct ${Object.keys(s.ctMentions).length} · 2l ${s.liquids2l} · 100ml ${s.liquids100ml}` : ""));
  }
  for (const sel of ["main", "#main", "#content", "article", "[role=main]", ".content", "#main-content"]) {
    console.log(`  ${sel}: ${$(sel).length} matches`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
