// Builds data/seed/airport-reference.json from the airportsdata reference set
// (github.com/mborsetti/airportsdata, MIT). Only airports present in the curated
// seed are kept, so the repo stays small. Run after adding an airport to the seed.
import fs from "node:fs";
import path from "node:path";

const CSV_URL = "https://raw.githubusercontent.com/mborsetti/airportsdata/main/airportsdata/airports.csv";
const root = path.join(import.meta.dirname, "..");
const seedPath = path.join(root, "data/seed/airports.json");
const outPath = path.join(root, "data/seed/airport-reference.json");

function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cur += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") { out.push(cur); cur = ""; }
    else cur += ch;
  }
  out.push(cur);
  return out;
}

async function main() {
  const seed = JSON.parse(fs.readFileSync(seedPath, "utf8")) as { airports: { icao: string; iata: string }[] };
  const wanted = new Set(seed.airports.map((a) => a.icao));

  const res = await fetch(CSV_URL);
  if (!res.ok) throw new Error(`airportsdata download failed: HTTP ${res.status}`);
  const lines = (await res.text()).split(/\r?\n/).filter(Boolean);
  const header = parseCsvLine(lines[0]);
  const col = (name: string) => header.indexOf(name);

  const out: Record<string, { city: string; country: string; lat: number; lon: number; tz: string }> = {};
  for (const line of lines.slice(1)) {
    const f = parseCsvLine(line);
    const icao = f[col("icao")];
    if (!wanted.has(icao)) continue;
    out[icao] = {
      city: f[col("city")],
      country: f[col("country")],
      lat: Number(f[col("lat")]),
      lon: Number(f[col("lon")]),
      tz: f[col("tz")],
    };
  }

  const missing = [...wanted].filter((icao) => !out[icao]);
  if (missing.length) throw new Error(`Not found in airportsdata: ${missing.join(", ")}`);

  const sorted = Object.fromEntries(Object.entries(out).sort(([a], [b]) => a.localeCompare(b)));
  fs.writeFileSync(outPath, JSON.stringify(sorted, null, 2) + "\n");
  console.log(`Wrote ${Object.keys(sorted).length} airports to ${path.relative(root, outPath)}`);
}

main().catch((e) => { console.error(e); process.exit(1); });
