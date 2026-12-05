"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";
import { coverage } from "@/lib/status";
import { countryName } from "@/lib/format";
import type { Airport } from "@/lib/types";
import { CoverageBadge } from "./Badge";

const AirportMap = dynamic(() => import("./AirportMap"), {
  ssr: false,
  loading: () => <div className="flex h-[70vh] items-center justify-center rounded-xl bg-slate-100 text-slate-500">Loading map…</div>,
});

type View = "list" | "map";

function subscribeHash(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

export default function Explorer({ airports }: { airports: Airport[] }) {
  // The chosen view lives in the URL hash so links like /#map work.
  const view = useSyncExternalStore<View>(subscribeHash, () => (window.location.hash === "#map" ? "map" : "list"), () => "list");
  const [query, setQuery] = useState("");
  const [country, setCountry] = useState("");
  const [onlyCt, setOnlyCt] = useState(false);
  const [onlyLiquids, setOnlyLiquids] = useState(false);

  const switchView = (v: View) => {
    history.replaceState(null, "", v === "map" ? "#map" : window.location.pathname);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  };

  const countries = useMemo(
    () => [...new Set(airports.map((a) => a.country))].sort((a, b) => countryName(a).localeCompare(countryName(b))),
    [airports],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return airports.filter((a) => {
      if (country && a.country !== country) return false;
      if (onlyCt && !(a.ct === "all" || a.ct === "some")) return false;
      if (onlyLiquids && !(a.liquids === "all" || a.liquids === "some")) return false;
      if (!q) return true;
      return [a.name, a.city, a.iata, a.icao, countryName(a.country)].some((s) => s.toLowerCase().includes(q));
    });
  }, [airports, query, country, onlyCt, onlyLiquids]);

  return (
    <div>
      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search airport, city or code (e.g. MUC)"
          aria-label="Search airports"
          className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-slate-900 shadow-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-200 md:max-w-sm"
        />
        <select
          value={country}
          onChange={(e) => setCountry(e.target.value)}
          aria-label="Filter by country"
          className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-slate-900 shadow-sm"
        >
          <option value="">All countries</option>
          {countries.map((c) => (
            <option key={c} value={c}>
              {countryName(c)}
            </option>
          ))}
        </select>
        <Toggle checked={onlyCt} onChange={setOnlyCt} label="Has CT scanners" />
        <Toggle checked={onlyLiquids} onChange={setOnlyLiquids} label="Liquids over 100 ml" />
        <div className="ml-auto inline-flex rounded-lg border border-slate-300 bg-white p-1 shadow-sm" role="tablist" aria-label="View">
          {(["list", "map"] as const).map((v) => (
            <button
              key={v}
              role="tab"
              aria-selected={view === v}
              onClick={() => switchView(v)}
              className={`rounded-md px-4 py-1.5 text-sm font-medium capitalize transition ${
                view === v ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      <p className="mt-3 text-sm text-slate-500">
        {filtered.length} of {airports.length} airports
      </p>

      {view === "map" ? (
        <div className="mt-3">
          <AirportMap airports={filtered} />
        </div>
      ) : (
        <ul className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((a) => (
            <AirportCard key={a.icao} airport={a} />
          ))}
          {filtered.length === 0 && <li className="text-slate-500">No airport matches these filters.</li>}
        </ul>
      )}
    </div>
  );
}

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="inline-flex cursor-pointer select-none items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 shadow-sm">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="h-4 w-4 accent-sky-600" />
      {label}
    </label>
  );
}

function AirportCard({ airport: a }: { airport: Airport }) {
  return (
    <li>
      <Link
        href={`/airport/${a.iata.toLowerCase()}`}
        className="block h-full rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-sky-300 hover:shadow-md"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">{a.name}</h3>
            <p className="text-sm text-slate-500">
              {a.city}, {countryName(a.country)}
            </p>
          </div>
          <span className="rounded-md bg-slate-900 px-2 py-1 font-mono text-sm font-semibold text-white">{a.iata}</span>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <CoverageBadge kind="ct" value={a.ct} />
          <CoverageBadge kind="liquids" value={a.liquids} />
        </div>
        {a.terminals.length > 1 && (
          <ul className="mt-4 space-y-1 text-sm">
            {a.terminals.map((t) => {
              const ct = coverage(t.checkpoints.map((c) => c.ct));
              return (
                <li key={t.name} className="flex items-center justify-between text-slate-600">
                  <span>{t.name}</span>
                  <span className={ct === "all" ? "text-emerald-700" : ct === "some" ? "text-amber-700" : ct === "none" ? "text-rose-700" : "text-slate-400"}>
                    {ct === "all" ? "CT" : ct === "some" ? "Partly CT" : ct === "none" ? "No CT" : "Unknown"}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </Link>
    </li>
  );
}
