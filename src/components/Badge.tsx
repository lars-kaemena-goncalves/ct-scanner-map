import { COVERAGE_TEXT, TRI_TEXT } from "@/lib/format";
import type { Coverage, Tri } from "@/lib/types";

// Status is shown as a small dot plus text, never colour alone.
export const COVERAGE_COLOR: Record<Coverage, string> = {
  all: "#1a7f4b",
  some: "#c27c0e",
  none: "#c4373a",
  unknown: "#a3a3a3",
};
const TRI_COLOR: Record<Tri, string> = { yes: COVERAGE_COLOR.all, no: COVERAGE_COLOR.none, unknown: COVERAGE_COLOR.unknown };

function Dot({ color, half }: { color: string; half?: boolean }) {
  return (
    <span
      aria-hidden
      className="inline-block h-2 w-2 shrink-0 rounded-full"
      style={half ? { background: `linear-gradient(90deg, ${color} 50%, transparent 50%)`, boxShadow: `inset 0 0 0 1.5px ${color}` } : { background: color }}
    />
  );
}

export function CoverageBadge({ kind, value }: { kind: "ct" | "liquids"; value: Coverage }) {
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap text-sm text-ink">
      <Dot color={COVERAGE_COLOR[value]} half={value === "some"} />
      {COVERAGE_TEXT[kind][value]}
    </span>
  );
}

export function TriBadge({ kind, value }: { kind: "ct" | "liquids"; value: Tri }) {
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap text-sm text-ink">
      <Dot color={TRI_COLOR[value]} />
      {TRI_TEXT[kind][value]}
    </span>
  );
}

export function Codes({ iata, icao, size = "sm" }: { iata: string; icao: string; size?: "sm" | "lg" }) {
  return (
    <span className={`inline-flex items-baseline gap-1.5 whitespace-nowrap tracking-wide ${size === "lg" ? "text-2xl" : "text-sm"}`}>
      <span className="font-semibold text-ink">{iata}</span>
      <span className="text-muted">/ {icao}</span>
    </span>
  );
}
