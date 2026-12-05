"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";
import { countryName } from "@/lib/format";
import type { Airport } from "@/lib/types";
import { CoverageBadge } from "./Badge";

const AirportMap = dynamic(() => import("./AirportMap"), {
  ssr: false,
  loading: () => <div className="flex h-[70vh] items-center justify-center border border-line text-muted">Loading map…</div>,
});

type View = "list" | "map";

function subscribeHash(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

const control =
  "border border-line bg-white px-3 py-2.5 text-[15px] text-ink outline-none transition-colors hover:border-[#cfcfcf] focus:border-ink";

export default function Explorer({ airports }: { airports: Airport[] }) {
  // The chosen view lives in the URL hash so links like /airports#map work.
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
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter by name, city, IATA or ICAO"
          aria-label="Filter airports"
          className={`${control} w-full lg:max-w-xs`}
        />
        <select value={country} onChange={(e) => setCountry(e.target.value)} aria-label="Filter by country" className={control}>
          <option value="">All countries</option>
          {countries.map((c) => (
            <option key={c} value={c}>
              {countryName(c)}
            </option>
          ))}
        </select>
        <Toggle checked={onlyCt} onChange={setOnlyCt} label="CT scanners" />
        <Toggle checked={onlyLiquids} onChange={setOnlyLiquids} label="Liquids over 100 ml" />
        <div className="flex gap-1 lg:ml-auto" role="tablist" aria-label="View">
          {(["list", "map"] as const).map((v) => (
            <button
              key={v}
              role="tab"
              aria-selected={view === v}
              onClick={() => switchView(v)}
              className={`px-4 py-2.5 text-[15px] capitalize transition-colors ${
                view === v ? "bg-ink text-white" : "text-muted hover:text-ink"
              }`}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      <p className="mt-6 text-sm text-muted">
        Showing {filtered.length} of {airports.length}
      </p>

      {view === "map" ? (
        <div className="mt-3">
          <AirportMap airports={filtered} />
        </div>
      ) : (
        <div className="mt-3 border-t border-line">
          <div className="hidden grid-cols-[1fr_7rem_12rem_12rem] gap-6 border-b border-line py-3 text-xs font-medium uppercase tracking-[0.08em] text-muted md:grid">
            <span>Airport</span>
            <span>IATA / ICAO</span>
            <span>CT scanners</span>
            <span>Liquids</span>
          </div>
          <ul>
            {filtered.map((a) => (
              <li key={a.icao} className="border-b border-line">
                <Link
                  href={`/airport/${a.iata.toLowerCase()}`}
                  className="group grid gap-x-6 gap-y-2 py-4 transition-colors hover:bg-[#fafafa] md:grid-cols-[1fr_7rem_12rem_12rem] md:items-baseline"
                >
                  <span>
                    <span className="text-ink underline-offset-4 group-hover:underline">{a.name}</span>
                    <span className="ml-2 text-sm text-muted">
                      {a.city}, {countryName(a.country)}
                    </span>
                  </span>
                  <span className="text-sm tracking-wide">
                    <span className="font-semibold">{a.iata}</span> <span className="text-muted">/ {a.icao}</span>
                  </span>
                  <CoverageBadge kind="ct" value={a.ct} />
                  <CoverageBadge kind="liquids" value={a.liquids} />
                </Link>
              </li>
            ))}
          </ul>
          {filtered.length === 0 && <p className="py-6 text-muted">No airport matches these filters.</p>}
        </div>
      )}
    </div>
  );
}

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label
      className={`inline-flex cursor-pointer select-none items-center gap-2 whitespace-nowrap border px-3 py-2.5 text-[15px] transition-colors ${
        checked ? "border-ink text-ink" : "border-line text-muted hover:text-ink"
      }`}
    >
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="h-4 w-4 accent-[#111111]" />
      {label}
    </label>
  );
}
