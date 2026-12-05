// MapLibre loads its web worker relative to its own module URL, which bundlers
// rewrite. Serving the worker from /public and pointing setWorkerUrl at it is
// the reliable way. Runs automatically before dev and build.
import fs from "node:fs";
import path from "node:path";

const root = path.join(import.meta.dirname, "..");
const src = path.join(root, "node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs");
const dest = path.join(root, "public/maplibre-gl-worker.mjs");
fs.mkdirSync(path.dirname(dest), { recursive: true });
fs.copyFileSync(src, dest);
