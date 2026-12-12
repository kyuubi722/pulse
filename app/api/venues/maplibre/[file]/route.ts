import { readFile } from "node:fs/promises";
import path from "node:path";

// Turbopack rewrites the URL MapLibre derives its worker from, so the worker 404s.
// This serves MapLibre's own worker files from node_modules; components/map/MapView.tsx points setWorkerUrl here.
const FILES = new Set(["maplibre-gl-worker.mjs", "maplibre-gl-shared.mjs", "maplibre-gl-worker-dev.mjs", "maplibre-gl-shared-dev.mjs"]);

export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  if (!FILES.has(file)) return new Response("not found", { status: 404 });
  const body = await readFile(path.join(process.cwd(), "node_modules/maplibre-gl/dist", file));
  return new Response(body, { headers: { "content-type": "text/javascript", "cache-control": "public, max-age=3600" } });
}
