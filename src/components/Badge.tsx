import { COVERAGE_TEXT, TRI_TEXT } from "@/lib/format";
import type { Coverage, Tri } from "@/lib/types";

const COVERAGE_STYLE: Record<Coverage, string> = {
  all: "bg-emerald-100 text-emerald-900 ring-emerald-600/20",
  some: "bg-amber-100 text-amber-900 ring-amber-600/20",
  none: "bg-rose-100 text-rose-900 ring-rose-600/20",
  unknown: "bg-slate-100 text-slate-700 ring-slate-500/20",
};
const COVERAGE_ICON: Record<Coverage, string> = { all: "●", some: "~", none: "○", unknown: "?" };

const TRI_STYLE: Record<Tri, string> = {
  yes: COVERAGE_STYLE.all,
  no: COVERAGE_STYLE.none,
  unknown: COVERAGE_STYLE.unknown,
};
const TRI_ICON: Record<Tri, string> = { yes: "✓", no: "✕", unknown: "?" };

const base = "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset whitespace-nowrap";

export function CoverageBadge({ kind, value }: { kind: "ct" | "liquids"; value: Coverage }) {
  return (
    <span className={`${base} ${COVERAGE_STYLE[value]}`}>
      <span aria-hidden>{COVERAGE_ICON[value]}</span>
      {COVERAGE_TEXT[kind][value]}
    </span>
  );
}

export function TriBadge({ kind, value }: { kind: "ct" | "liquids"; value: Tri }) {
  return (
    <span className={`${base} ${TRI_STYLE[value]}`}>
      <span aria-hidden>{TRI_ICON[value]}</span>
      {TRI_TEXT[kind][value]}
    </span>
  );
}

export const COVERAGE_COLOR: Record<Coverage, string> = {
  all: "#059669",
  some: "#d97706",
  none: "#e11d48",
  unknown: "#94a3b8",
};
