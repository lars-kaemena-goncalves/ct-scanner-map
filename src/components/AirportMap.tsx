"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import { Map as MapLibreMap, NavigationControl, Popup, setWorkerUrl, type GeoJSONSource } from "maplibre-gl";
import { useEffect, useRef } from "react";
import { COVERAGE_TEXT, countryName } from "@/lib/format";
import type { Airport } from "@/lib/types";
import { COVERAGE_COLOR } from "./Badge";

// Free vector tiles, no API key needed. Attribution is added by the style.
const STYLE_URL = "https://tiles.openfreemap.org/styles/positron";

// Copied to /public by scripts/copy-maplibre-worker.mjs.
setWorkerUrl("/maplibre-gl-worker.mjs");

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

function toGeoJson(airports: Airport[]): GeoJSON.FeatureCollection {
  return {
    type: "FeatureCollection",
    features: airports.map((a) => ({
      type: "Feature",
      geometry: { type: "Point", coordinates: [a.lon, a.lat] },
      properties: {
        iata: a.iata,
        icao: a.icao,
        name: a.name,
        place: `${a.city}, ${countryName(a.country)}`,
        ct: a.ct,
        liquids: a.liquids,
        color: COVERAGE_COLOR[a.ct],
      },
    })),
  };
}

export default function AirportMap({ airports }: { airports: Airport[] }) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<MapLibreMap | null>(null);
  const latest = useRef(airports);

  useEffect(() => {
    if (!container.current) return;
    const m = new MapLibreMap({
      container: container.current,
      style: STYLE_URL,
      center: [10, 50],
      zoom: 3.6,
      cooperativeGestures: true,
    });
    map.current = m;
    m.addControl(new NavigationControl({ showCompass: false }), "top-right");

    m.on("load", () => {
      m.addSource("airports", { type: "geojson", data: toGeoJson(latest.current) });
      m.addLayer({
        id: "airports",
        type: "circle",
        source: "airports",
        paint: {
          "circle-radius": ["interpolate", ["linear"], ["zoom"], 3, 6, 8, 11],
          "circle-color": ["get", "color"],
          "circle-stroke-width": 2,
          "circle-stroke-color": "#ffffff",
        },
      });
      m.addLayer({
        id: "airport-labels",
        type: "symbol",
        source: "airports",
        minzoom: 4.5,
        layout: { "text-field": ["get", "iata"], "text-size": 11, "text-offset": [0, 1.3], "text-font": ["Noto Sans Bold"] },
        paint: { "text-color": "#0f172a", "text-halo-color": "#ffffff", "text-halo-width": 1.5 },
      });

      m.on("click", "airports", (e) => {
        const f = e.features?.[0];
        if (!f || f.geometry.type !== "Point") return;
        const p = f.properties as { iata: string; icao: string; name: string; place: string; ct: Airport["ct"]; liquids: Airport["liquids"] };
        new Popup({ offset: 12 })
          .setLngLat(f.geometry.coordinates as [number, number])
          .setHTML(
            `<div style="font-family:inherit;min-width:180px">
              <strong style="font-size:15px;font-weight:600">${escapeHtml(p.name)}</strong> <span style="color:#6b6b6b;font-size:13px">${escapeHtml(p.iata)} / ${escapeHtml(p.icao)}</span>
              <div style="color:#6b6b6b;font-size:12px;margin-top:2px">${escapeHtml(p.place)}</div>
              <div style="margin-top:6px;font-size:13px">${COVERAGE_TEXT.ct[p.ct]}<br/>${COVERAGE_TEXT.liquids[p.liquids]}</div>
              <a href="/airport/${escapeHtml(p.iata.toLowerCase())}" style="display:inline-block;margin-top:8px;color:#0b57d0">Terminal details →</a>
            </div>`,
          )
          .addTo(m);
      });
      m.on("mouseenter", "airports", () => (m.getCanvas().style.cursor = "pointer"));
      m.on("mouseleave", "airports", () => (m.getCanvas().style.cursor = ""));
    });

    return () => {
      m.remove();
      map.current = null;
    };
  }, []);

  // Update markers when filters change, without recreating the map.
  useEffect(() => {
    latest.current = airports;
    const src = map.current?.getSource("airports") as GeoJSONSource | undefined;
    src?.setData(toGeoJson(airports));
  }, [airports]);

  return (
    <div className="relative">
      <div ref={container} className="h-[70vh] w-full overflow-hidden border border-line" />
      <div className="pointer-events-none absolute bottom-8 left-3 border border-line bg-white px-3 py-2 text-xs text-ink">
        {(["all", "some", "none", "unknown"] as const).map((k) => (
          <div key={k} className="flex items-center gap-2">
            <span className="inline-block h-3 w-3 rounded-full" style={{ background: COVERAGE_COLOR[k] }} />
            {COVERAGE_TEXT.ct[k]}
          </div>
        ))}
      </div>
    </div>
  );
}
