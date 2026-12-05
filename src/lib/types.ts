export type Tri = "yes" | "no" | "unknown";

export type CheckpointType = "main" | "fastlane" | "smartlane" | "transfer";

/** Ordered from strongest to weakest, see docs/NOTES.md. */
export const SOURCE_TYPES = [
  "official-security-page",
  "authority",
  "press-release",
  "news",
  "personal-observation",
  /** We looked and found nothing. Shown so "unknown" is traceable. */
  "none",
] as const;
export type SourceType = (typeof SOURCE_TYPES)[number];

export type Evidence = {
  url: string | null;
  type: SourceType;
  /** ISO 8601, YYYY-MM-DD or YYYY-MM. Never invent precision. */
  observedAt: string;
  title: string;
};

export type Votes = { up: number; down: number };

export type Checkpoint = {
  /** Stable id derived from airport, terminal, area and name. Votes attach to it. */
  id: string;
  terminal: string;
  area: string | null;
  name: string;
  type: CheckpointType;
  ct: Tri;
  liquids: Tri;
  notes: string | null;
  source: Evidence;
  votes: Votes;
};

export type Terminal = { name: string; checkpoints: Checkpoint[] };

/** Airport level rollup of all checkpoints. */
export type Coverage = "all" | "some" | "none" | "unknown";

export type Airport = {
  icao: string;
  iata: string;
  name: string;
  city: string;
  country: string;
  lat: number;
  lon: number;
  note: string | null;
  /** The airport's own security information page, if known. */
  officialUrl: string | null;
  terminals: Terminal[];
  ct: Coverage;
  liquids: Coverage;
  /** Most recent observedAt across all checkpoints. */
  lastObserved: string;
};

export type ScrapeSignals = {
  ctMentions: Record<string, number>;
  liquids2l: number;
  liquids100ml: number;
  textLength: number;
};

export type SourceStatus = {
  id: string;
  icao: string;
  url: string;
  lastRunAt: string | null;
  ok: boolean | null;
  error: string | null;
  changed: boolean | null;
  lastChangedAt: string | null;
  signals: ScrapeSignals | null;
  review: string[];
};
