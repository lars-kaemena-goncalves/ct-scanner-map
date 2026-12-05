import seed from "../../data/seed/airports.json";
import reference from "../../data/seed/airport-reference.json";
import { checkpointId, rollup } from "./status";
import type { Airport, CheckpointType, Evidence, SourceType, Tri } from "./types";

type SeedCheckpoint = {
  name: string;
  area?: string;
  type: string;
  ct: string;
  liquids: string;
  source: string;
  notes?: string;
};
type SeedAirport = {
  icao: string;
  iata: string;
  name: string;
  note?: string;
  officialUrl?: string;
  terminals: { name: string; checkpoints: SeedCheckpoint[] }[];
};
type SeedFile = {
  sources: Record<string, { url: string | null; type: string; observedAt: string; title: string }>;
  airports: SeedAirport[];
};
type Reference = Record<string, { city: string; country: string; lat: number; lon: number }>;

const TRI = new Set(["yes", "no", "unknown"]);
const TYPES = new Set(["main", "fastlane", "smartlane", "transfer"]);

/** Parses the curated seed file into the app's Airport shape, validating as it goes. */
export function loadSeedAirports(): Airport[] {
  const file = seed as SeedFile;
  const ref = reference as Reference;

  return file.airports.map((a) => {
    const r = ref[a.icao];
    if (!r) throw new Error(`Seed: no reference coordinates for ${a.icao}. Run npm run seed:enrich.`);
    return rollup({
      icao: a.icao,
      iata: a.iata,
      name: a.name,
      city: r.city,
      country: r.country,
      lat: r.lat,
      lon: r.lon,
      note: a.note ?? null,
      officialUrl: a.officialUrl ?? null,
      terminals: a.terminals.map((t) => ({
        name: t.name,
        checkpoints: t.checkpoints.map((c) => {
          const src = file.sources[c.source];
          if (!src) throw new Error(`Seed: unknown source "${c.source}" at ${a.icao}`);
          if (!TRI.has(c.ct) || !TRI.has(c.liquids)) throw new Error(`Seed: bad status at ${a.icao} ${c.name}`);
          if (!TYPES.has(c.type)) throw new Error(`Seed: bad type "${c.type}" at ${a.icao}`);
          const evidence: Evidence = {
            url: src.url,
            type: src.type as SourceType,
            observedAt: src.observedAt,
            title: src.title,
          };
          return {
            id: checkpointId(a.icao, t.name, c.area ?? null, c.name),
            terminal: t.name,
            area: c.area ?? null,
            name: c.name,
            type: c.type as CheckpointType,
            ct: c.ct as Tri,
            liquids: c.liquids as Tri,
            notes: c.notes ?? null,
            source: evidence,
            votes: { up: 0, down: 0 },
          };
        }),
      })),
    });
  });
}
