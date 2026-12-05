"use client";

import { useRouter } from "next/navigation";
import { useId, useMemo, useRef, useState } from "react";
import { searchAirports, type SearchEntry } from "@/lib/search";

export default function SearchBox({ entries, autoFocus }: { entries: SearchEntry[]; autoFocus?: boolean }) {
  const router = useRouter();
  const listId = useId();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const results = useMemo(() => searchAirports(entries, query), [entries, query]);

  const go = (e: SearchEntry | undefined) => {
    if (!e) return;
    setOpen(false);
    router.push(`/airport/${e.iata.toLowerCase()}`);
  };

  return (
    <div className="relative">
      <input
        ref={inputRef}
        type="search"
        role="combobox"
        aria-expanded={open && results.length > 0}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-label="Search airports"
        autoFocus={autoFocus}
        value={query}
        placeholder="Airport, city, IATA or ICAO code"
        onChange={(e) => {
          setQuery(e.target.value);
          setActive(0);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 120)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setActive((a) => Math.min(a + 1, results.length - 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActive((a) => Math.max(a - 1, 0));
          } else if (e.key === "Enter") {
            e.preventDefault();
            go(results[active]);
          } else if (e.key === "Escape") {
            setOpen(false);
          }
        }}
        className="w-full border-0 border-b-2 border-ink bg-transparent px-0 pb-3 pt-2 text-2xl text-ink outline-none transition-colors placeholder:text-[#b5b5b5] focus:border-accent sm:text-3xl"
      />
      {open && query.trim() && (
        <ul id={listId} role="listbox" className="absolute left-0 right-0 top-full z-20 mt-2 border border-line bg-white">
          {results.length === 0 && <li className="px-4 py-3 text-muted">No tracked airport matches “{query}”.</li>}
          {results.map((r, i) => (
            <li
              key={r.icao}
              role="option"
              aria-selected={i === active}
              onMouseEnter={() => setActive(i)}
              onMouseDown={(e) => {
                e.preventDefault();
                go(r);
              }}
              className={`flex cursor-pointer items-baseline justify-between gap-4 px-4 py-3 transition-colors ${i === active ? "bg-[#f4f4f4]" : ""}`}
            >
              <span>
                <span className="text-ink">{r.name}</span>
                <span className="ml-2 text-sm text-muted">
                  {r.city}, {r.countryName}
                </span>
              </span>
              <span className="shrink-0 text-sm tracking-wide">
                <span className="font-semibold">{r.iata}</span> <span className="text-muted">/ {r.icao}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
