import { Heart, MapPin } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { formatDistance, formatRate } from '../../../shared/lib/format';
import { cx } from '../../../shared/lib/cx';
import type { Item, Shop } from '../../../shared/types';
import { StatusChip } from '../../../shared/ui/StatusChip';
import { ItemThumb } from './Placeholders';
import { paths } from '../../../shared/routing/paths';

interface ItemCardProps {
  item: Pick<Item, 'id' | 'name' | 'categorySlug' | 'rate' | 'rateUnit' | 'status'>;
  shop: Pick<Shop, 'name'>;
  km?: number;
  layout?: 'grid' | 'row';
  /** The cover photo, when the owner uploaded one. */
  photoUrl?: string | null;
}

/**
 * Solid listing card (design.md 10.6). The whole card links to the item; the favorite button sits
 * outside the link so both stay independently operable.
 */
export function ItemCard({ item, shop, km, layout = 'grid', photoUrl }: ItemCardProps) {
  const [saved, setSaved] = useState(false);
  const unavailable = item.status !== 'active';
  const row = layout === 'row';

  return (
    <article
      className={cx(
        'surface-card group relative overflow-hidden transition-[transform,box-shadow] duration-200 ease-standard hover:-translate-y-0.5 hover:shadow-floating',
        row && 'flex',
      )}
    >
      <ItemThumb
        categorySlug={item.categorySlug}
        photoUrl={photoUrl}
        muted={unavailable}
        className={row ? 'w-32 shrink-0 sm:w-40' : 'aspect-[4/3]'}
      />
      <div className={cx('flex min-w-0 flex-1 flex-col gap-1.5 p-4', row && 'py-3.5')}>
        <h3 className="line-clamp-2 text-body-lg font-semibold leading-snug text-ink">
          <Link to={paths.item(item.id)} className="outline-none after:absolute after:inset-0 after:rounded-[inherit] focus-visible:after:outline-3 focus-visible:after:outline-primary/40">
            {item.name}
          </Link>
        </h3>
        <p className="truncate text-caption text-ink-soft">{shop.name}</p>
        <p className="tabular text-h4 font-bold text-primary">{formatRate(item.rate, item.rateUnit)}</p>
        <div className="mt-auto flex flex-wrap items-center gap-2 pt-1">
          <StatusChip status={unavailable ? 'UNAVAILABLE' : 'AVAILABLE'} />
          {km !== undefined && (
            <span className="tabular inline-flex items-center gap-1 text-caption text-ink-soft">
              <MapPin className="size-3.5" aria-hidden />
              {formatDistance(km)}
            </span>
          )}
        </div>
      </div>
      <button
        type="button"
        onClick={() => setSaved((s) => !s)}
        aria-pressed={saved}
        aria-label={saved ? `Remove ${item.name} from saved` : `Save ${item.name}`}
        className={cx(
          'glass-panel absolute z-10 grid size-11 place-items-center rounded-full transition-transform duration-200 ease-bounce active:scale-90',
          row ? 'left-2 top-2 size-9' : 'right-3 top-3',
        )}
      >
        <Heart
          aria-hidden
          className={cx(
            'size-5 transition-[fill,color,transform] duration-200',
            saved ? 'scale-110 fill-primary text-primary' : 'text-ink-soft',
          )}
        />
      </button>
    </article>
  );
}
