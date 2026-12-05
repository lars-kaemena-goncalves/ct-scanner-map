import { describe, expect, it } from "vitest";
import sources from "../data/seed/sources.json";
import { loadSeedAirports } from "../src/lib/seed";

describe("seed data", () => {
  const airports = loadSeedAirports();

  it("loads and validates every airport", () => expect(airports.length).toBeGreaterThan(40));

  it("has unique IATA codes and checkpoint ids", () => {
    const iatas = airports.map((a) => a.iata);
    expect(new Set(iatas).size).toBe(iatas.length);
    const ids = airports.flatMap((a) => a.terminals.flatMap((t) => t.checkpoints.map((c) => c.id)));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("only monitors airports that exist in the seed", () => {
    const icaos = new Set(airports.map((a) => a.icao));
    for (const s of sources) expect(icaos.has(s.icao)).toBe(true);
  });

  it("splits Stuttgart by terminal", () => {
    const str = airports.find((a) => a.iata === "STR")!;
    expect(str.ct).toBe("some");
    expect(str.terminals.map((t) => t.name)).toEqual(["Terminal 1", "Terminal 2", "Terminal 3", "Terminal 4"]);
  });
});
