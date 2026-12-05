import { describe, expect, it } from "vitest";
import { searchAirports, type SearchEntry } from "../src/lib/search";

const e = (iata: string, icao: string, name: string, city: string, countryName: string): SearchEntry => ({
  iata, icao, name, city, country: "", countryName,
});
const list = [
  e("MUC", "EDDM", "Munich", "Munich", "Germany"),
  e("FMM", "EDJA", "Memmingen", "Memmingen", "Germany"),
  e("WRO", "EPWR", "Wrocław", "Wrocław", "Poland"),
  e("LHR", "EGLL", "London Heathrow", "London", "United Kingdom"),
  e("LGW", "EGKK", "London Gatwick", "London", "United Kingdom"),
];

describe("searchAirports", () => {
  it("finds by IATA and ICAO code first", () => {
    expect(searchAirports(list, "muc")[0].iata).toBe("MUC");
    expect(searchAirports(list, "EDJA")[0].iata).toBe("FMM");
  });
  it("matches names, words and cities", () => {
    expect(searchAirports(list, "gatw")[0].iata).toBe("LGW");
    expect(searchAirports(list, "london").map((r) => r.iata).sort()).toEqual(["LGW", "LHR"]);
  });
  it("ignores accents and special letters", () => expect(searchAirports(list, "wroclaw")[0].iata).toBe("WRO"));
  it("matches by country", () => expect(searchAirports(list, "pola")[0].iata).toBe("WRO"));
  it("returns nothing for an empty query", () => expect(searchAirports(list, "  ")).toEqual([]));
});
