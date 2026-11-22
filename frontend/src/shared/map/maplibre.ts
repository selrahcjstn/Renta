/**
 * The one place MapLibre is set up. Import maps from here, never from 'maplibre-gl' directly, and
 * only inside lazy-loaded modules so the ~1 MB library downloads only when a map is on screen.
 */
import { setWorkerUrl } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';

// Vite pre-bundles maplibre-gl, which breaks its own relative worker URL; point it at the
// self-contained worker file explicitly (works in dev and in the production build).
setWorkerUrl(workerUrl);

export { AttributionControl, LngLatBounds, Map as MapLibreMap, Marker, NavigationControl } from 'maplibre-gl';

/** MapTiler's light "Dataviz" style: quiet colors that let the coral pins stand out. */
export const styleUrl = (key: string) => `https://api.maptiler.com/maps/dataviz/style.json?key=${encodeURIComponent(key)}`;
