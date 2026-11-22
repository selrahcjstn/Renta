import { config } from '../config';

const apiOrigin = (() => {
  try {
    return new URL(config.apiUrl).origin;
  } catch {
    return '';
  }
})();

/**
 * Turns a stored photo reference into a URL the browser can load: `/uploads/…` paths live on the
 * API server; full URLs (such as Google profile photos) are used as they are.
 */
export function mediaUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  if (path.startsWith('/uploads/')) return `${apiOrigin}${path}`;
  return /^https:\/\//.test(path) ? path : null;
}
