import { ChevronRight, ImageOff, Plus } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { cx } from '../../../shared/lib/cx';
import { formatRate } from '../../../shared/lib/format';
import { paths } from '../../../shared/routing/paths';
import { ButtonLink } from '../../../shared/ui/Button';
import { ErrorState, Skeleton } from '../../../shared/ui/States';
import { ItemThumb } from '../../catalog/components/Placeholders';
import { useMyItems, type Listing, type ListingStatus } from '../api/items-api';
import { ListingStatusChip } from './ListingStatusChip';

const TABS: { id: 'all' | ListingStatus; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'active', label: 'Published' },
  { id: 'draft', label: 'Drafts' },
  { id: 'unavailable', label: 'Unavailable' },
  { id: 'archived', label: 'Archived' },
];

/** Listing management on the owner dashboard (PRD ITEM-09): every item in every status, newest first. */
export function ListingsSection({ stats, empty }: { stats: (activeCount: number) => ReactNode; empty: ReactNode }) {
  const items = useMyItems();
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('all');

  if (items.isPending) {
    return (
      <div className="mt-6 flex flex-col gap-3" aria-busy="true" aria-label="Loading your items">
        <Skeleton className="h-24 rounded-xl" />
        <Skeleton className="h-20 rounded-xl" />
        <Skeleton className="h-20 rounded-xl" />
      </div>
    );
  }
  if (items.isError) return <ErrorState title="Couldn't load your items." onRetry={() => void items.refetch()} />;

  const all = items.data;
  const visible = (tab === 'all' ? all.filter((i) => i.status !== 'archived') : all.filter((i) => i.status === tab));
  const count = (id: (typeof TABS)[number]['id']) => (id === 'all' ? all.filter((i) => i.status !== 'archived').length : all.filter((i) => i.status === id).length);

  return (
    <>
      {stats(all.filter((i) => i.status === 'active').length)}
      {all.length === 0 ? (
        <div className="relative">
          {empty}
          <div className="-mt-6 flex justify-center pb-4">
            <ButtonLink to={paths.newListing} className="rounded-full px-6" icon={<Plus className="size-5" aria-hidden />}>
              Add your first item
            </ButtonLink>
          </div>
        </div>
      ) : (
        <section className="mt-8" aria-labelledby="listings-title">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="listings-title" className="text-h3 font-bold tracking-tight">Your items</h2>
            <ButtonLink to={paths.newListing} size="sm" className="rounded-full px-5" icon={<Plus className="size-4" aria-hidden />}>
              Add item
            </ButtonLink>
          </div>
          <div role="tablist" aria-label="Filter items" className="scrollbar-none mt-4 flex gap-1 overflow-x-auto">
            {TABS.map((t) => (
              <button
                key={t.id}
                role="tab"
                type="button"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
                className={cx('min-h-10 shrink-0 rounded-full px-4 text-label font-semibold transition-colors', tab === t.id ? 'bg-ink text-white' : 'text-ink-soft hover:bg-white')}
              >
                {t.label} <span className="tabular ml-1 opacity-70">{count(t.id)}</span>
              </button>
            ))}
          </div>
          {visible.length === 0 ? (
            <p className="mt-4 rounded-xl border border-dashed border-line bg-surface px-4 py-8 text-center text-body text-ink-soft">No items here.</p>
          ) : (
            <ul className="mt-4 flex flex-col gap-3">
              {visible.map((item) => (
                <li key={item.id}>
                  <ListingRow item={item} />
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </>
  );
}

function ListingRow({ item }: { item: Listing }) {
  return (
    <Link to={paths.editListing(item.id)} className="surface-card group flex items-center gap-4 p-3 pr-4 transition-shadow hover:shadow-floating">
      <ItemThumb categorySlug={item.category.slug} photoUrl={item.images[0]?.thumbnailUrl} muted={item.status === 'archived'} className="size-18 shrink-0 rounded-lg" />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold text-ink">{item.name}</span>
        <span className="tabular block text-label font-bold text-primary">{formatRate(item.rentalRate, item.rateUnit)}</span>
        <span className="mt-1 flex flex-wrap items-center gap-2">
          <ListingStatusChip status={item.status} />
          <span className="text-caption text-ink-soft">{item.category.name}</span>
          {item.images.length === 0 && (
            <span className="inline-flex items-center gap-1 text-caption text-warning-ink">
              <ImageOff className="size-3.5" aria-hidden /> No photos
            </span>
          )}
        </span>
      </span>
      <ChevronRight className="size-5 shrink-0 text-ink-muted transition-transform group-hover:translate-x-0.5" aria-hidden />
    </Link>
  );
}
