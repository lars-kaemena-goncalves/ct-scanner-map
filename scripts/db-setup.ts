// Creates the schema and syncs curated data from data/seed into the database.
// Idempotent. Curated fields are overwritten from the seed files, votes and
// scraper history are kept. Checkpoints removed from the seed are deactivated,
// not deleted, so their votes survive if they come back.
import fs from "node:fs";
import path from "node:path";
import postgres from "postgres";
import sources from "../data/seed/sources.json";
import { loadSeedAirports } from "../src/lib/seed";

async function main() {
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!url) {
    console.log("db-setup: no DATABASE_URL set, skipping. The site will serve the seed data read-only.");
    return;
  }
  // Preview deployments must not overwrite production data with an unmerged seed.
  const env = process.env.VERCEL_ENV;
  if (env && env !== "production" && !process.env.DB_SETUP_PREVIEW) {
    console.log(`db-setup: skipping on ${env} deployment. Set DB_SETUP_PREVIEW=1 to sync a preview database.`);
    return;
  }
  const sql = postgres(url, { max: 1, prepare: false, onnotice: () => {} });
  const schema = fs.readFileSync(path.join(import.meta.dirname, "..", "db", "schema.sql"), "utf8");
  await sql.unsafe(schema);

  const airports = loadSeedAirports();
  await sql.begin(async (tx) => {
    for (const a of airports) {
      await tx`
        insert into airports (icao, iata, name, city, country, lat, lon, note, official_url, is_active, updated_at)
        values (${a.icao}, ${a.iata}, ${a.name}, ${a.city}, ${a.country}, ${a.lat}, ${a.lon}, ${a.note}, ${a.officialUrl}, true, now())
        on conflict (icao) do update set
          iata = excluded.iata, name = excluded.name, city = excluded.city, country = excluded.country,
          lat = excluded.lat, lon = excluded.lon, note = excluded.note, official_url = excluded.official_url, is_active = true, updated_at = now()`;
    }
    await tx`update airports set is_active = false where icao <> all(${airports.map((a) => a.icao)})`;

    const ids: string[] = [];
    for (const a of airports) {
      for (const [ti, t] of a.terminals.entries()) {
        for (const [ci, c] of t.checkpoints.entries()) {
          ids.push(c.id);
          await tx`
            insert into checkpoints (id, airport_icao, terminal, terminal_sort, area, name, type, sort, ct_scanner,
              liquids_lifted, notes, source_url, source_type, source_title, observed_at, is_active, updated_at)
            values (${c.id}, ${a.icao}, ${t.name}, ${ti}, ${c.area}, ${c.name}, ${c.type}, ${ci}, ${c.ct},
              ${c.liquids}, ${c.notes}, ${c.source.url}, ${c.source.type}, ${c.source.title}, ${c.source.observedAt}, true, now())
            on conflict (id) do update set
              airport_icao = excluded.airport_icao, terminal = excluded.terminal, terminal_sort = excluded.terminal_sort,
              area = excluded.area, name = excluded.name, type = excluded.type, sort = excluded.sort,
              ct_scanner = excluded.ct_scanner, liquids_lifted = excluded.liquids_lifted, notes = excluded.notes,
              source_url = excluded.source_url, source_type = excluded.source_type, source_title = excluded.source_title,
              observed_at = excluded.observed_at, is_active = true, updated_at = now()`;
        }
      }
    }
    await tx`update checkpoints set is_active = false where id <> all(${ids})`;

    for (const s of sources) {
      await tx`
        insert into sources (id, airport_icao, url, selector, is_active)
        values (${s.id}, ${s.icao}, ${s.url}, ${s.selector}, true)
        on conflict (id) do update set airport_icao = excluded.airport_icao, url = excluded.url,
          selector = excluded.selector, is_active = true`;
    }
    await tx`update sources set is_active = false where id <> all(${sources.map((s) => s.id)})`;
  });

  const [{ count }] = await sql<{ count: number }[]>`select count(*)::int as count from checkpoints where is_active`;
  console.log(`db-setup: ${airports.length} airports, ${count} active checkpoints, ${sources.length} sources synced.`);
  await sql.end();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
