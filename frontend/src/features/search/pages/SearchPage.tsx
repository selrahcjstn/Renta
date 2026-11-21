import { LayoutGrid, Rows3 } from 'lucide-react';
import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { useLocationContext } from '../../../shared/location/LocationProvider';
import { cx } from '../../../shared/lib/cx';
import { Button } from '../../../shared/ui/Button';
import { IconButton } from '../../../shared/ui/IconButton';
import { EmptyState } from '../../../shared/ui/States';
import { searchItems, type SortKey } from '../../catalog/catalog';
import { CategoryChips } from '../../catalog/components/CategoryChips';
import { ItemCard } from '../../catalog/components/ItemCard';
import { SearchBar } from '../../catalog/components/SearchBar';

const SORTS: { key: SortKey; label: string }[] = [
  { key: 'relevance', label: 'Best match' },
  { key: 'distance', label: 'Nearest' },
  { key: 'price', label: 'Lowest price' },
];

/** Search results (design.md 12.4, PRD DISC-03..12). The query lives in the URL so it can be shared. */
export function SearchPage() {
  const [params, setParams] = useSearchParams();
  const { location } = useLocationContext();
  const [layout, setLayout] = useState<'grid' | 'row'>('grid');

  const text = params.get('q') ?? '';
  const category = params.get('category');
  const sort = (params.get('sort') as SortKey | null) ?? 'relevance';
  const availableOnly = params.get('available') === '1';

  const update = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    setParams(next, { replace: true });
  };

  const results = searchItems({ text, category, sort, from: location, availableOnly });

  return (
    <div className="page pt-5 md:pt-8">
      <h1 className="text-h3 font-bold tracking-tight">{text ? `Results for “${text}”` : 'Browse rentals'}</h1>
      <SearchBar key={text} defaultValue={text} onSearch={(q) => update({ q: q || null })} className="mt-4" />

      <div className="mt-4">
        <CategoryChips selected={category} onSelect={(slug) => update({ category: slug })} />
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <p className="text-label text-ink-soft" aria-live="polite">
          <span className="tabular font-semibold text-ink">{results.length}</span>{' '}
          {results.length === 1 ? 'item' : 'items'}
        </p>
        <label className="ml-auto inline-flex min-h-11 cursor-pointer items-center gap-2 text-label font-medium text-ink-soft">
          <input
            type="checkbox"
            checked={availableOnly}
            onChange={(e) => update({ available: e.target.checked ? '1' : null })}
            className="size-4.5 accent-primary"
          />
          Available only
        </label>
        <label className="sr-only" htmlFor="sort">
          Sort by
        </label>
        <select
          id="sort"
          value={sort}
          onChange={(e) => update({ sort: e.target.value === 'relevance' ? null : e.target.value })}
          className="min-h-11 rounded-sm border border-line bg-surface px-3 text-label font-semibold text-ink"
        >
          {SORTS.map((s) => (
            <option key={s.key} value={s.key}>
              {s.label}
            </option>
          ))}
        </select>
        <div className="hidden gap-1 sm:flex" role="group" aria-label="Layout">
          <IconButton label="Grid view" tone={layout === 'grid' ? 'surface' : 'plain'} aria-pressed={layout === 'grid'} icon={<LayoutGrid className="size-5" aria-hidden />} onClick={() => setLayout('grid')} />
          <IconButton label="List view" tone={layout === 'row' ? 'surface' : 'plain'} aria-pressed={layout === 'row'} icon={<Rows3 className="size-5" aria-hidden />} onClick={() => setLayout('row')} />
        </div>
      </div>

      {results.length === 0 ? (
        <EmptyState
          pose="searching"
          title="Nothing nearby yet."
          description="Try a different keyword, another category or a wider search area."
          action={
            <Button variant="secondary" onClick={() => setParams({}, { replace: true })}>
              Clear filters
            </Button>
          }
        />
      ) : (
        <div
          className={cx(
            'mt-4 grid gap-4',
            layout === 'grid' ? 'grid-cols-1 min-[420px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4' : 'grid-cols-1 lg:grid-cols-2',
          )}
        >
          {results.map(({ item, shop, km }) => (
            <ItemCard key={item.id} item={item} shop={shop} km={km} layout={layout} />
          ))}
        </div>
      )}
    </div>
  );
}
