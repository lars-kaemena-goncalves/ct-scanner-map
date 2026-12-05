import { countryName } from "./format";
import type { SearchEntry } from "./search";
import type { Airport } from "./types";

export function toSearchEntries(airports: Airport[]): SearchEntry[] {
  return airports.map((a) => ({ iata: a.iata, icao: a.icao, name: a.name, city: a.city, country: a.country, countryName: countryName(a.country) }));
}
