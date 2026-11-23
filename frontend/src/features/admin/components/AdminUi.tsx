import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { useEffect, useId, useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router';
import { cx } from '../../../shared/lib/cx';
import { Button } from '../../../shared/ui/Button';
import { EmptyState, ErrorState, Skeleton } from '../../../shared/ui/States';
import type { ListParams, Page } from '../api/admin-api';

/** Building blocks shared by the admin tables (design.md 12.14: solid surfaces, clear tables and filters). */

/** The page heading, also used as the tab title so several admin tabs can be told apart. */
export function AdminPageHeader({ title, description }: { title: string; description: string }) {
  useEffect(() => {
    const previous = document.title;
    document.title = `${title} · Renta admin`;
    return () => {
      document.title = previous;
    };
  }, [title]);
  return (
    <header className="mb-4">
      <h1 className="text-h2 font-bold text-ink">{title}</h1>
      <p className="text-body text-ink-soft">{description}</p>
    </header>
  );
}

/** The search, filter and page live in the address, so a view can be reloaded or shared. */
export function useListParams(): [ListParams, (next: ListParams) => void] {
  const [search, setSearch] = useSearchParams();
  const params: ListParams = {
    q: search.get('q') ?? undefined,
    status: search.get('status') ?? undefined,
    page: Number(search.get('page')) || 1,
  };
  const update = (next: ListParams) => {
    const merged = { ...params, page: 1, ...next };
    const query = new URLSearchParams();
    if (merged.q) query.set('q', merged.q);
    if (merged.status) query.set('status', merged.status);
    if (merged.page && merged.page > 1) query.set('page', String(merged.page));
    setSearch(query, { replace: true });
  };
  return [params, update];
}

interface FilterBarProps {
  params: ListParams;
  onChange: (next: ListParams) => void;
  placeholder: string;
  statuses?: { value: string; label: string }[];
  /** The label of the "no filter" option. */
  allLabel?: string;
}

/** Keyed by the search in the address, so going back or following a link resets the box. */
export function FilterBar(props: FilterBarProps) {
  return <FilterForm key={props.params.q ?? ''} {...props} />;
}

function FilterForm({ params, onChange, placeholder, statuses, allLabel = 'All statuses' }: FilterBarProps) {
  const searchId = useId();
  const statusId = useId();
  const [q, setQ] = useState(params.q ?? '');

  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        onChange({ q: q.trim() || undefined });
      }}
      className="mb-4 flex flex-col gap-2 sm:flex-row"
    >
      <label htmlFor={searchId} className="sr-only">
        Search
      </label>
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-muted" aria-hidden />
        <input
          id={searchId}
          type="search"
          value={q}
          maxLength={100}
          onChange={(e) => setQ(e.target.value)}
          placeholder={placeholder}
          className="min-h-11 w-full rounded-md border border-line bg-surface py-2 pl-9 pr-3 text-body outline-none focus:border-primary"
        />
      </div>
      {statuses && (
        <>
          <label htmlFor={statusId} className="sr-only">
            Status
          </label>
          <select
            id={statusId}
            value={params.status ?? ''}
            onChange={(e) => onChange({ status: e.target.value || undefined })}
            className="min-h-11 rounded-md border border-line bg-surface px-3 text-body outline-none focus:border-primary"
          >
            <option value="">{allLabel}</option>
            {statuses.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </>
      )}
      <Button type="submit" variant="secondary" size="sm">
        Search
      </Button>
    </form>
  );
}

interface ListViewProps<T> {
  query: { data?: Page<T>; isError: boolean; isFetching: boolean; refetch: () => unknown };
  params: ListParams;
  onPage: (page: number) => void;
  /** Names the table for screen readers. */
  label: string;
  columns: string[];
  row: (item: T) => ReactNode;
  empty: string;
}

/** A table that scrolls sideways inside its own card on narrow screens, with paging below. */
export function ListView<T extends { id: string }>({ query, params, onPage, label, columns, row, empty }: ListViewProps<T>) {
  if (query.isError) return <ErrorState description="We couldn't load this list." onRetry={() => void query.refetch()} />;
  if (!query.data) return <Skeleton className="h-64" />;
  const { results, total, page, pageSize } = query.data;
  if (results.length === 0) {
    return <EmptyState pose="searching" title={params.q || params.status ? 'Nothing matches' : empty} description={params.q || params.status ? 'Try other words or another status.' : undefined} />;
  }
  const pages = Math.max(1, Math.ceil(total / pageSize));
  return (
    <div className={cx('transition-opacity', query.isFetching && 'opacity-70')}>
      <div className="overflow-x-auto rounded-lg border border-line bg-surface">
        <table className="w-full min-w-[640px] text-left text-body" aria-label={label}>
          <thead className="border-b border-line bg-canvas text-caption font-semibold uppercase tracking-wide text-ink-soft">
            <tr>
              {columns.map((c) => (
                <th key={c} scope="col" className="px-4 py-2.5">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">{results.map((item) => row(item))}</tbody>
        </table>
      </div>
      <nav aria-label="Pages" className="mt-3 flex items-center justify-between gap-2 text-caption text-ink-soft">
        <span className="tabular">
          {total} {total === 1 ? 'result' : 'results'} · page {page} of {pages}
        </span>
        <span className="flex gap-1">
          <Button variant="ghost" size="sm" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Previous page">
            <ChevronLeft className="size-4" aria-hidden />
          </Button>
          <Button variant="ghost" size="sm" disabled={page >= pages} onClick={() => onPage(page + 1)} aria-label="Next page">
            <ChevronRight className="size-4" aria-hidden />
          </Button>
        </span>
      </nav>
    </div>
  );
}

export const Cell = ({ children, className }: { children: ReactNode; className?: string }) => <td className={cx('px-4 py-3 align-top', className)}>{children}</td>;

/** Two lines: the name and something to tell it apart (an email, a shop). */
export function Who({ name, detail }: { name: string; detail?: string | null }) {
  return (
    <span className="block min-w-0">
      <span className="block font-semibold text-ink">{name}</span>
      {detail && <span className="block break-all text-caption text-ink-soft">{detail}</span>}
    </span>
  );
}

const TONES: Record<string, string> = {
  active: 'bg-success-tint text-success-ink',
  visible: 'bg-success-tint text-success-ink',
  resolved: 'bg-success-tint text-success-ink',
  COMPLETED: 'bg-success-tint text-success-ink',
  open: 'bg-warning-tint text-warning-ink',
  reviewing: 'bg-info-tint text-info-ink',
  paused: 'bg-warning-tint text-warning-ink',
  draft: 'bg-canvas text-ink-soft',
  unavailable: 'bg-canvas text-ink-soft',
  archived: 'bg-canvas text-ink-soft',
  dismissed: 'bg-canvas text-ink-soft',
  deactivated: 'bg-canvas text-ink-soft',
  suspended: 'bg-danger-tint text-danger-ink',
  hidden: 'bg-danger-tint text-danger-ink',
  OVERDUE: 'bg-danger-tint text-danger-ink',
};

const LABELS: Record<string, string> = { reviewing: 'Under review' };

export const statusText = (status: string) => LABELS[status] ?? (status.charAt(0).toUpperCase() + status.slice(1).toLowerCase()).replace(/_/g, ' ');

/** A status in words with a tone; the text always carries the meaning (design.md 10.10). */
export function AdminStatus({ status }: { status: string }) {
  return <span className={cx('inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-caption font-semibold', TONES[status] ?? 'bg-info-tint text-info-ink')}>{statusText(status)}</span>;
}
