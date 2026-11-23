import { ADMIN_PAGE_SIZE } from './dto/admin.dto.js';

/**
 * Admin tables filter in memory, like discovery does, which is fine at MVP scale. The words of
 * the search must all appear somewhere in the row's text, ignoring case.
 */
export function matches(q: string | undefined, ...fields: (string | null | undefined)[]): boolean {
  const terms = (q ?? '').toLowerCase().split(/\s+/).filter(Boolean);
  if (terms.length === 0) return true;
  const text = fields.filter(Boolean).join(' ').toLowerCase();
  return terms.every((term) => text.includes(term));
}

export function paginate<T>(rows: T[], page = 1) {
  const start = (page - 1) * ADMIN_PAGE_SIZE;
  return { results: rows.slice(start, start + ADMIN_PAGE_SIZE), total: rows.length, page, pageSize: ADMIN_PAGE_SIZE };
}

/** Newest first, with the id as a stable tie-break. */
export const newestFirst = (a: { createdAt: Date; id: string }, b: { createdAt: Date; id: string }) =>
  b.createdAt.getTime() - a.createdAt.getTime() || (a.id < b.id ? 1 : -1);

/** First 120 characters of a message, for report summaries. */
export const excerpt = (text: string, max = 120) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);
