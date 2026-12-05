// Daily source check. For every official security page in data/seed/sources.json:
//   1. respect robots.txt, fetch politely (one request at a time, delay between hosts)
//   2. extract text with the documented CSS selector (fails loudly when it matches nothing)
//   3. hash the extracted text, not the raw HTML, so rotating banners do not count as changes
//   4. count CT and liquid keywords and compare them with what we publish
// The scraper never changes published data. It records runs and raises review flags,
// which show up on /sources and on each airport page.
//
// Without DATABASE_URL it prints the results and writes data/scrape-results.json.
import fs from "node:fs";
import path from "node:path";
import postgres from "postgres";
import sources from "../data/seed/sources.json";
import { DELAY_MS, checkSource, sleep } from "../src/lib/scrape";
import { loadSeedAirports } from "../src/lib/seed";
import type { Tri } from "../src/lib/types";

async function main() {
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  const sql = url ? postgres(url, { max: 1, prepare: false }) : null;

  // What we publish, per airport, for comparison with the page.
  const published = new Map<string, { ct: Tri[]; liquids: Tri[] }>();
  if (sql) {
    const rows = await sql<{ airport_icao: string; ct_scanner: Tri; liquids_lifted: Tri }[]>`
      select airport_icao, ct_scanner, liquids_lifted from checkpoints where is_active`;
    for (const r of rows) {
      const p = published.get(r.airport_icao) ?? { ct: [], liquids: [] };
      p.ct.push(r.ct_scanner);
      p.liquids.push(r.liquids_lifted);
      published.set(r.airport_icao, p);
    }
  } else {
    for (const a of loadSeedAirports()) {
      const cps = a.terminals.flatMap((t) => t.checkpoints);
      published.set(a.icao, { ct: cps.map((c) => c.ct), liquids: cps.map((c) => c.liquids) });
    }
  }

  const results: Awaited<ReturnType<typeof checkSource>>[] = [];
  for (const [i, source] of sources.entries()) {
    let previousHash: string | null = null;
    if (sql) {
      const [last] = await sql<{ text_hash: string | null }[]>`
        select text_hash from scrape_runs where source_id = ${source.id} and ok order by ran_at desc limit 1`;
      previousHash = last?.text_hash ?? null;
    }
    const result = await checkSource(source, previousHash, published.get(source.icao) ?? { ct: [], liquids: [] });
    results.push(result);

    const label = result.ok ? (result.review.length ? "REVIEW" : "OK") : result.blocked ? "BLOCK" : "FAIL";
    console.log(`${label.padEnd(6)} ${source.id}`);
    if (result.error) console.log(`       ${result.error}`);
    if (result.signals) {
      const ct = Object.entries(result.signals.ctMentions).map(([k, v]) => `${k} (${v})`).join(", ") || "none";
      console.log(`       ct: ${ct} | 2 l: ${result.signals.liquids2l} | 100 ml: ${result.signals.liquids100ml} | ${result.signals.textLength} chars`);
    }
    for (const reason of result.review) console.log(`       review: ${reason}`);

    if (sql) {
      await sql`
        insert into scrape_runs (source_id, ok, http_status, text_hash, changed, signals, review, error)
        values (${result.sourceId}, ${result.ok}, ${result.httpStatus}, ${result.textHash}, ${result.changed},
                ${result.signals ? sql.json(result.signals) : null}, ${sql.json(result.review)}, ${result.error})`;
    }
    if (i < sources.length - 1) await sleep(DELAY_MS);
  }

  const blocked = results.filter((r) => r.blocked).length;
  const failed = results.filter((r) => !r.ok && !r.blocked).length;
  const review = results.filter((r) => r.review.length > 0).length;
  const ok = results.length - failed - blocked;
  console.log(`\nSummary: ${ok} ok (${review} need review), ${blocked} blocked by the site, ${failed} failed`);

  if (sql) {
    await sql.end();
    // Tell the deployed site to refresh its cached source status.
    const site = process.env.SITE_URL;
    const secret = process.env.REVALIDATE_SECRET;
    if (site && secret) {
      const res = await fetch(`${site.replace(/\/$/, "")}/api/revalidate`, {
        method: "POST",
        headers: { Authorization: `Bearer ${secret}` },
      });
      console.log(`Revalidate ${site}: HTTP ${res.status}`);
    }
  } else {
    const out = path.join(import.meta.dirname, "..", "data", "scrape-results.json");
    fs.writeFileSync(out, JSON.stringify({ ranAt: new Date().toISOString(), results }, null, 2));
    console.log(`No DATABASE_URL set. Results written to ${path.relative(process.cwd(), out)}`);
  }

  // A broken selector should turn the GitHub Action red so someone notices.
  // Sites that block bots are shown on /sources instead, since no code change fixes them.
  if (failed > 0) process.exitCode = 1;
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
