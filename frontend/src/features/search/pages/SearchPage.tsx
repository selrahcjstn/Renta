import { LayoutGrid, Rows3 } from 'lucide-react';
import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { useLocationContext } from '../../../shared/location/LocationProvider';
import { cx } from '../../../shared/lib/cx';
import { MONEY_RULE } from '../../../shared/lib/money';
import { Button } from '../../../shared/ui/Button';
import { IconButton } from '../../../shared/ui/IconButton';
import { EmptyState, ErrorState, Skeleton } from '../../../shared/ui/States';
import { cardAsItem } from '../../catalog/adapters';
import { useItemSearch, useShopSearch, type ItemSort } from '../../catalog/api/discovery';
import { CategoryChips } from '../../catalog/components/CategoryChips';
import { ItemCard } from '../../catalog/components/ItemCard';
import { SearchBar } from '../../catalog/components/SearchBar';
import { ShopCard } from '../../catalog/components/ShopCard';
import { PriceRange } from '../components/PriceRange';

const SORTS: { key: ItemSort; label: string }[] = [
  { key: 'relevance', label: 'Best match' },
  { key: 'distance', label: 'Nearest' },
  { key: 'price', label: 'Lowest price' },
  { key: 'newest', label: 'Newest' },
];
const isSort = (value: string | null): value is ItemSort => SORTS.some((s) => s.key === value);
/** An amount from the URL, or nothing when it was edited into something invalid. */
const amount = (value: string | null) => (value && MONEY_RULE.test(value) ? value : null);

/** Search results (design.md 12.4, PRD DISC-03..12). The query lives in the URL so it can be shared. */
export function SearchPage() {
  const [params, setParams] = useSearchParams();
  const { location } = useLocationContext();
  const [layout, setLayout] = useState<'grid' | 'row'>('grid');

  const text = params.get('q') ?? '';
  const category = params.get('category');
  const sortParam = params.get('sort');
  const sort: ItemSort = isSort(sortParam) ? sortParam : 'relevance';
  const availableOnly = params.get('available') === '1';
  const minRate = amount(params.get('min'));
  const maxRate = amount(params.get('max'));

  const update = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    setParams(next, { replace: true });
  };

  const search = useItemSearch({ q: text, category, sort, availableOnly, minRate, maxRate }, location);
  const results = search.data?.pages.flatMap((page) => page.results);
  const total = search.data?.pages[0]?.total ?? 0;
  // Shops whose name matches the words (PRD DISC-04), shown above the items.
  const shops = useShopSearch({ q: text, pageSize: 4 }, location, Boolean(text)).data?.results ?? [];

  return (
    <div className="page pt-5 md:pt-8">
      <h1 className="text-h3 font-bold tracking-tight">{text ? `Results for “${text}”` : 'Browse rentals'}</h1>
      <SearchBar key={text} defaultValue={text} onSearch={(q) => update({ q: q || null })} className="mt-4" />

      <div className="mt-4">
        <CategoryChips selected={category} onSelect={(slug) => update({ category: slug })} />
      </div>

      {shops.length > 0 && (
        <section className="mt-6" aria-labelledby="shops-title">
          <h2 id="shops-title" className="text-h4 font-semibold">
            Shops
          </h2>
          <div className="scrollbar-none -mx-[var(--page-gutter)] mt-3 flex gap-4 overflow-x-auto px-[var(--page-gutter)] pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-4">
            {shops.map((shop) => (
              <ShopCard key={shop.id} shop={shop} />
            ))}
          </div>
        </section>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <p className="text-label text-ink-soft" aria-live="polite">
          {results ? (
            <>
              <span className="tabular font-semibold text-ink">{total}</span> {total === 1 ? 'item' : 'items'}
            </>
          ) : (
            'Searching…'
          )}
        </p>
        <div className="ml-auto">
          <PriceRange min={minRate} max={maxRate} onChange={({ min, max }) => update({ min, max })} />
        </div>
        <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-label font-medium text-ink-soft">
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

      {search.isError ? (
        <ErrorState className="mt-4" description="We couldn't load rentals." onRetry={() => void search.refetch()} />
      ) : !results ? (
        <div className="mt-4 grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-72" />
          ))}
        </div>
      ) : results.length === 0 ? (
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
        <>
          <div
            className={cx(
              'mt-4 grid gap-4 transition-opacity',
              layout === 'grid' ? 'grid-cols-1 min-[420px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4' : 'grid-cols-1 lg:grid-cols-2',
              search.isPlaceholderData && 'opacity-60',
            )}
          >
            {results.map((card) => (
              <ItemCard key={card.id} item={cardAsItem(card)} shop={card.shop} km={card.distanceKm ?? undefined} layout={layout} photoUrl={card.coverUrl} />
            ))}
          </div>
          {search.hasNextPage && (
            <div className="mt-6 flex justify-center">
              <Button variant="secondary" loading={search.isFetchingNextPage} onClick={() => void search.fetchNextPage()}>
                Show more
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
