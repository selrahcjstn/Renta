import { ChevronRight, MapPin, Star } from 'lucide-react';
import { Link } from 'react-router';
import { formatDistance } from '../../../shared/lib/format';
import { paths } from '../../../shared/routing/paths';
import { ShopBadge } from '../../owner/components/ShopBadge';
import type { ShopCard as ShopCardData } from '../api/discovery';
import { HueCover, hueFrom } from './Placeholders';

/** Shop card (design.md 10.7). Ratings appear only once reviews exist, so every shop is new for now. */
export function ShopCard({ shop }: { shop: ShopCardData }) {
  return (
    <article className="surface-card group relative w-64 shrink-0 overflow-hidden transition-[transform,box-shadow] duration-200 ease-standard hover:-translate-y-0.5 hover:shadow-floating sm:w-auto">
      <HueCover hue={hueFrom(shop.id)} className="h-24" />
      <ShopBadge name={shop.name} logoUrl={shop.logoUrl} className="absolute left-4 top-16 size-12 rounded-md text-body-lg ring-4 ring-surface" />
      <div className="px-4 pb-4 pt-8">
        <h3 className="truncate text-body-lg font-semibold text-ink">
          <Link to={paths.shop(shop.id)} className="outline-none after:absolute after:inset-0">
            {shop.name}
          </Link>
        </h3>
        <p className="truncate text-caption text-ink-soft">
          {shop.providerType === 'business' ? 'Rental shop' : 'Individual owner'} · {shop.area}
        </p>
        <div className="tabular mt-3 flex items-center gap-3 whitespace-nowrap text-caption text-ink-soft">
          {shop.distanceKm !== null && (
            <span className="inline-flex items-center gap-1">
              <MapPin className="size-3.5" aria-hidden />
              {formatDistance(shop.distanceKm)}
            </span>
          )}
          {shop.rating ? (
            <span className="inline-flex min-w-0 items-center gap-1">
              <Star className="size-3.5 fill-accent text-accent" aria-hidden />
              <span className="font-semibold text-ink">{shop.rating.average}</span>
              <span className="text-ink-muted">({shop.rating.count})</span>
            </span>
          ) : (
            <span className="min-w-0 truncate text-ink-muted">New on Renta</span>
          )}
          <span className="ml-auto shrink-0">
            {shop.activeListings} {shop.activeListings === 1 ? 'item' : 'items'}
          </span>
        </div>
      </div>
      <ChevronRight className="absolute right-3 top-28 size-4 text-ink-muted transition-transform group-hover:translate-x-0.5" aria-hidden />
    </article>
  );
}
