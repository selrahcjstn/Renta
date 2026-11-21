import { CalendarDays, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { RENTALS } from '../../../mocks/sample-data';
import { formatDate, formatPeso } from '../../../shared/lib/format';
import { cx } from '../../../shared/lib/cx';
import { ButtonLink } from '../../../shared/ui/Button';
import { EmptyState } from '../../../shared/ui/States';
import { StatusChip } from '../../../shared/ui/StatusChip';
import { getItem, getShop } from '../../catalog/catalog';
import { ItemThumb } from '../../catalog/components/Placeholders';
import { isClosed } from '../timeline';
import { paths } from '../../../shared/routing/paths';

/** My rentals: active requests and rentals first, history second (PRD TRACK-07). */
export function RentalsPage() {
  const [tab, setTab] = useState<'active' | 'history'>('active');
  const rentals = RENTALS.filter((r) => (tab === 'history') === isClosed(r.status));

  return (
    <div className="page max-w-3xl pt-5 md:pt-8">
      <h1 className="text-h3 font-bold tracking-tight">My rentals</h1>
      <div role="tablist" aria-label="Rentals" className="mt-4 inline-flex rounded-full border border-line bg-surface p-1">
        {(['active', 'history'] as const).map((name) => (
          <button
            key={name}
            role="tab"
            type="button"
            aria-selected={tab === name}
            onClick={() => setTab(name)}
            className={cx(
              'min-h-10 rounded-full px-5 text-label font-semibold capitalize transition-colors',
              tab === name ? 'bg-primary-tint text-primary-dark' : 'text-ink-soft hover:text-ink',
            )}
          >
            {name}
          </button>
        ))}
      </div>

      {rentals.length === 0 ? (
        <EmptyState
          pose={tab === 'active' ? 'sleepy' : 'empty'}
          title={tab === 'active' ? 'No active rentals.' : 'No past rentals yet.'}
          description="When you send a rental request, you can follow it here."
          action={<ButtonLink to={paths.search} variant="secondary">Find something to rent</ButtonLink>}
        />
      ) : (
        <ul role="tabpanel" className="mt-4 flex flex-col gap-3">
          {rentals.map((rental) => {
            const item = getItem(rental.itemId);
            const shop = item && getShop(item.shopId);
            if (!item || !shop) return null;
            return (
              <li key={rental.id}>
                <Link to={paths.rental(rental.id)} className="surface-card group flex items-center gap-3 p-3 transition-shadow hover:shadow-floating">
                  <ItemThumb categorySlug={item.categorySlug} className="size-18 shrink-0 rounded-md" />
                  <span className="min-w-0 flex-1">
                    <StatusChip status={rental.status} />
                    <span className="mt-1 block truncate font-semibold">{item.name}</span>
                    <span className="tabular flex flex-wrap items-center gap-x-3 text-caption text-ink-soft">
                      <span>{shop.name}</span>
                      <span className="inline-flex items-center gap-1">
                        <CalendarDays className="size-3.5" aria-hidden />
                        {formatDate(rental.startsAt)} – {formatDate(rental.endsAt)}
                      </span>
                      <span>Est. {formatPeso(rental.estimate)}</span>
                    </span>
                  </span>
                  <ChevronRight className="size-5 text-ink-muted transition-transform group-hover:translate-x-0.5" aria-hidden />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
