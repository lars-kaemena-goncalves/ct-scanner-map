import type { Airport, Checkpoint, Coverage, Terminal, Tri, Votes } from "./types";

export function coverage(values: Tri[]): Coverage {
  if (values.length === 0) return "unknown";
  const yes = values.filter((v) => v === "yes").length;
  const no = values.filter((v) => v === "no").length;
  if (yes === values.length) return "all";
  if (yes > 0) return "some";
  if (no === values.length) return "none";
  return "unknown";
}

export function allCheckpoints(terminals: Terminal[]): Checkpoint[] {
  return terminals.flatMap((t) => t.checkpoints);
}

/** Compares partial ISO dates (YYYY-MM or YYYY-MM-DD) lexically, which is correct for ISO. */
export function latestDate(dates: string[]): string {
  return dates.reduce((a, b) => (b > a ? b : a), "");
}

export function rollup(
  base: Omit<Airport, "ct" | "liquids" | "lastObserved">,
): Airport {
  const cps = allCheckpoints(base.terminals);
  return {
    ...base,
    ct: coverage(cps.map((c) => c.ct)),
    liquids: coverage(cps.map((c) => c.liquids)),
    lastObserved: latestDate(cps.map((c) => c.source.observedAt)),
  };
}

/** A checkpoint is disputed when the community clearly disagrees with it. */
export function isDisputed(votes: Votes): boolean {
  return votes.down >= 3 && votes.down > votes.up;
}

export function confirmations(votes: Votes): number {
  return votes.up - votes.down;
}

export function checkpointId(icao: string, terminal: string, area: string | null, name: string): string {
  const slug = (s: string) =>
    s
      .replace(/ł/g, "l").replace(/Ł/g, "L").replace(/ß/g, "ss").replace(/ø/g, "o").replace(/æ/g, "ae")
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  return [icao.toLowerCase(), slug(terminal), area ? slug(area) : "", slug(name)].filter(Boolean).join("--");
}
