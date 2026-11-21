import { ChevronRight, MapPin, Star } from 'lucide-react';
import { Link } from 'react-router';
import { formatDistance } from '../../../shared/lib/format';
import type { Shop } from '../../../shared/types';
import { itemsOfShop } from '../catalog';
import { ShopCover, ShopLogo } from './Placeholders';
import { paths } from '../../../shared/routing/paths';

/** Shop card (design.md 10.7). Ratings appear only when backed by real reviews. */
export function ShopCard({ shop, km }: { shop: Shop; km: number }) {
  const listings = itemsOfShop(shop.id).filter((i) => i.status === 'active').length;
  return (
    <article className="surface-card group relative w-64 shrink-0 overflow-hidden transition-[transform,box-shadow] duration-200 ease-standard hover:-translate-y-0.5 hover:shadow-floating sm:w-auto">
      <ShopCover shop={shop} className="h-24" />
      <ShopLogo shop={shop} className="absolute left-4 top-16 size-12 rounded-md text-body-lg ring-4 ring-surface" />
      <div className="px-4 pb-4 pt-8">
        <h3 className="truncate text-body-lg font-semibold text-ink">
          <Link to={paths.shop(shop.id)} className="outline-none after:absolute after:inset-0">
            {shop.name}
          </Link>
        </h3>
        <p className="truncate text-caption text-ink-soft">
          {shop.providerType === 'business' ? 'Rental shop' : 'Individual owner'} · {shop.tagline}
        </p>
        <div className="tabular mt-3 flex items-center gap-3 text-caption text-ink-soft">
          <span className="inline-flex items-center gap-1">
            <MapPin className="size-3.5" aria-hidden />
            {formatDistance(km)}
          </span>
          {shop.rating ? (
            <span className="inline-flex items-center gap-1">
              <Star className="size-3.5 fill-accent text-accent" aria-hidden />
              {shop.rating.average}
              <span className="text-ink-muted">({shop.rating.count})</span>
            </span>
          ) : (
            <span className="text-ink-muted">New on Renta</span>
          )}
          <span className="ml-auto">{listings} items</span>
        </div>
      </div>
      <ChevronRight className="absolute right-3 top-28 size-4 text-ink-muted transition-transform group-hover:translate-x-0.5" aria-hidden />
    </article>
  );
}
