export type SearchEntry = { iata: string; icao: string; name: string; city: string; country: string; countryName: string };

const norm = (s: string) =>
  s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/ł/g, "l");

/** Ranks airports for a query: exact codes first, then name or city prefixes, then substrings. */
export function searchAirports(entries: SearchEntry[], query: string, limit = 8): SearchEntry[] {
  const q = norm(query.trim());
  if (!q) return [];
  const scored: { e: SearchEntry; score: number }[] = [];
  for (const e of entries) {
    const name = norm(e.name);
    const city = norm(e.city);
    const country = norm(e.countryName);
    let score = 0;
    if (norm(e.iata) === q || norm(e.icao) === q) score = 100;
    else if (name.startsWith(q) || city.startsWith(q)) score = 60;
    else if (name.split(/[\s-]+/).some((w) => w.startsWith(q)) || city.split(/[\s-]+/).some((w) => w.startsWith(q))) score = 45;
    else if (name.includes(q) || city.includes(q)) score = 30;
    else if (country.startsWith(q)) score = 20;
    else if (norm(e.iata).startsWith(q) || norm(e.icao).startsWith(q)) score = 15;
    if (score > 0) scored.push({ e, score });
  }
  return scored
    .sort((a, b) => b.score - a.score || a.e.name.localeCompare(b.e.name))
    .slice(0, limit)
    .map((s) => s.e);
}
