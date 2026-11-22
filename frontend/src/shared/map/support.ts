import { config } from '../config';

let webGlSupport: boolean | undefined;

/** Whether this browser can draw MapLibre maps. Checked once. */
export function supportsWebGl(): boolean {
  if (webGlSupport === undefined) {
    try {
      const canvas = document.createElement('canvas');
      webGlSupport = !!(canvas.getContext('webgl2') ?? canvas.getContext('webgl'));
    } catch {
      webGlSupport = false;
    }
  }
  return webGlSupport;
}

/** The MapTiler key when a live map can be shown, otherwise null (use the fallback). */
export function liveMapKey(): string | null {
  return config.mapTilerKey && supportsWebGl() ? config.mapTilerKey : null;
}
