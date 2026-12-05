import { cacheLife, cacheTag } from "next/cache";
import sourcesSeed from "../../data/seed/sources.json";
import { getSql } from "./db";
import { loadSeedAirports } from "./seed";
import { rollup } from "./status";
import type { Airport, CheckpointType, ScrapeSignals, SourceStatus, SourceType, Terminal, Tri } from "./types";

export type AirportData = {
  airports: Airport[];
  /** True when data comes from the database, which is what enables voting. */
  live: boolean;
};

type Row = {
  icao: string;
  iata: string;
  airport_name: string;
  city: string;
  country: string;
  lat: number;
  lon: number;
  airport_note: string | null;
  official_url: string | null;
  id: string;
  terminal: string;
  area: string | null;
  name: string;
  type: string;
  ct_scanner: string;
  liquids_lifted: string;
  notes: string | null;
  source_url: string | null;
  source_type: string;
  source_title: string;
  observed_at: string;
  up: number;
  down: number;
};

async function loadFromDatabase(): Promise<Airport[] | null> {
  const sql = getSql();
  if (!sql) return null;
  const rows = await sql<Row[]>`
    select a.icao, a.iata, a.name as airport_name, a.city, a.country, a.lat, a.lon, a.note as airport_note, a.official_url,
           c.id, c.terminal, c.area, c.name, c.type, c.ct_scanner, c.liquids_lifted, c.notes,
           c.source_url, c.source_type, c.source_title, c.observed_at,
           coalesce(v.up, 0)::int as up, coalesce(v.down, 0)::int as down
    from airports a
    join checkpoints c on c.airport_icao = a.icao and c.is_active
    left join (
      select checkpoint_id,
             count(*) filter (where value = 1) as up,
             count(*) filter (where value = -1) as down
      from votes group by checkpoint_id
    ) v on v.checkpoint_id = c.id
    where a.is_active
    order by a.name, c.terminal_sort, c.sort`;
  if (rows.length === 0) return null;

  const byAirport = new Map<string, { head: Row; terminals: Map<string, Terminal> }>();
  for (const r of rows) {
    let entry = byAirport.get(r.icao);
    if (!entry) {
      entry = { head: r, terminals: new Map() };
      byAirport.set(r.icao, entry);
    }
    let terminal = entry.terminals.get(r.terminal);
    if (!terminal) {
      terminal = { name: r.terminal, checkpoints: [] };
      entry.terminals.set(r.terminal, terminal);
    }
    terminal.checkpoints.push({
      id: r.id,
      terminal: r.terminal,
      area: r.area,
      name: r.name,
      type: r.type as CheckpointType,
      ct: r.ct_scanner as Tri,
      liquids: r.liquids_lifted as Tri,
      notes: r.notes,
      source: { url: r.source_url, type: r.source_type as SourceType, observedAt: r.observed_at, title: r.source_title },
      votes: { up: r.up, down: r.down },
    });
  }

  return [...byAirport.values()].map(({ head, terminals }) =>
    rollup({
      icao: head.icao,
      iata: head.iata,
      name: head.airport_name,
      city: head.city,
      country: head.country,
      lat: head.lat,
      lon: head.lon,
      note: head.airport_note,
      officialUrl: head.official_url,
      terminals: [...terminals.values()],
    }),
  );
}

export async function getAirportData(): Promise<AirportData> {
  "use cache";
  cacheTag("airports");
  cacheLife("hours");

  try {
    const fromDb = await loadFromDatabase();
    if (fromDb) return { airports: fromDb, live: true };
  } catch (error) {
    console.error("Database unavailable, falling back to seed data:", error);
  }
  const airports = loadSeedAirports().sort((a, b) => a.name.localeCompare(b.name));
  return { airports, live: false };
}

export async function getAirport(iata: string): Promise<{ airport: Airport | null; live: boolean }> {
  const { airports, live } = await getAirportData();
  const code = iata.toUpperCase();
  return { airport: airports.find((a) => a.iata === code) ?? null, live };
}

type SourceRow = {
  id: string;
  airport_icao: string;
  url: string;
  ran_at: Date | null;
  ok: boolean | null;
  error: string | null;
  changed: boolean | null;
  signals: ScrapeSignals | null;
  review: string[] | null;
  last_changed_at: Date | null;
};

export async function getSourceStatuses(): Promise<{ sources: SourceStatus[]; live: boolean }> {
  "use cache";
  cacheTag("sources");
  cacheLife("hours");

  const sql = getSql();
  if (sql) {
    try {
      const rows = await sql<SourceRow[]>`
        select s.id, s.airport_icao, s.url, r.ran_at, r.ok, r.error, r.changed, r.signals, r.review,
               (select max(ran_at) from scrape_runs x where x.source_id = s.id and x.changed) as last_changed_at
        from sources s
        left join lateral (
          select * from scrape_runs r where r.source_id = s.id order by ran_at desc limit 1
        ) r on true
        where s.is_active
        order by s.id`;
      if (rows.length > 0) {
        return {
          live: true,
          sources: rows.map((r) => ({
            id: r.id,
            icao: r.airport_icao,
            url: r.url,
            lastRunAt: r.ran_at ? r.ran_at.toISOString() : null,
            ok: r.ok,
            error: r.error,
            changed: r.changed,
            lastChangedAt: r.last_changed_at ? r.last_changed_at.toISOString() : null,
            signals: r.signals,
            review: r.review ?? [],
          })),
        };
      }
    } catch (error) {
      console.error("Database unavailable for sources:", error);
    }
  }
  return {
    live: false,
    sources: sourcesSeed.map((s) => ({
      id: s.id,
      icao: s.icao,
      url: s.url,
      lastRunAt: null,
      ok: null,
      error: null,
      changed: null,
      lastChangedAt: null,
      signals: null,
      review: [],
    })),
  };
}

/** Used until enough real page views exist. Busiest airports by 2025 traffic. */
const FALLBACK_TOP = ["EGLL", "LFPG", "EHAM", "EDDF", "EDDM"];

/** The five most opened airport pages, topped up with large hubs while data is sparse. */
export async function getTopAirports(): Promise<Airport[]> {
  "use cache";
  cacheTag("top");
  cacheLife("hours");

  const { airports } = await getAirportData();
  const byIcao = new Map(airports.map((a) => [a.icao, a]));
  let ranked: string[] = [];
  const sql = getSql();
  if (sql) {
    try {
      const rows = await sql<{ icao: string }[]>`select icao from airport_views order by views desc, updated_at desc limit 5`;
      ranked = rows.map((r) => r.icao);
    } catch (error) {
      console.error("top airports unavailable:", error);
    }
  }
  const codes = [...new Set([...ranked, ...FALLBACK_TOP])].filter((c) => byIcao.has(c)).slice(0, 5);
  return codes.map((c) => byIcao.get(c)!);
}
