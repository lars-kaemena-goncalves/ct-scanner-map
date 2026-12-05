import type { CheckpointType, Coverage, SourceType, Tri } from "./types";

const regionNames = new Intl.DisplayNames(["en"], { type: "region" });
export function countryName(code: string): string {
  try {
    return regionNames.of(code) ?? code;
  } catch {
    return code;
  }
}

export function formatObserved(iso: string): string {
  if (!iso) return "unknown";
  const [y, m, d] = iso.split("-").map(Number);
  const opts: Intl.DateTimeFormatOptions = d ? { day: "numeric", month: "short", year: "numeric" } : { month: "short", year: "numeric" };
  return new Date(Date.UTC(y, (m || 1) - 1, d || 1)).toLocaleDateString("en-GB", { ...opts, timeZone: "UTC" });
}

export const SOURCE_LABEL: Record<SourceType, string> = {
  "official-security-page": "Official airport page",
  authority: "Authority",
  "press-release": "Press release",
  news: "News report",
  "personal-observation": "Personal observation",
  none: "No public source found",
};

export const TYPE_LABEL: Record<CheckpointType, string> = {
  main: "Main",
  fastlane: "Fast lane",
  smartlane: "Smart lane",
  transfer: "Transfer",
};

export const COVERAGE_TEXT: Record<"ct" | "liquids", Record<Coverage, string>> = {
  ct: { all: "CT everywhere", some: "CT at some checkpoints", none: "No CT", unknown: "CT unknown" },
  liquids: { all: "Liquids up to 2 L", some: "2 L at some checkpoints", none: "100 ml limit", unknown: "Liquids unknown" },
};

export const TRI_TEXT: Record<"ct" | "liquids", Record<Tri, string>> = {
  ct: { yes: "CT scanner", no: "No CT", unknown: "Unknown" },
  liquids: { yes: "Up to 2 L", no: "100 ml", unknown: "Unknown" },
};
