"use client";

import { useEffect } from "react";

export default function ViewBeacon({ icao }: { icao: string }) {
  useEffect(() => {
    const key = `ctsm:viewed:${icao}`;
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
    navigator.sendBeacon?.("/api/views", new Blob([JSON.stringify({ icao })], { type: "application/json" }));
  }, [icao]);
  return null;
}
