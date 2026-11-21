import { ArrowRight, List, Map as MapIcon, MapPin, Star, X } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useLocationContext } from '../../../shared/location/LocationProvider';
import { formatDistance } from '../../../shared/lib/format';
import { cx } from '../../../shared/lib/cx';
import { Chip } from '../../../shared/ui/Chip';
import { IconButton } from '../../../shared/ui/IconButton';
import { EmptyState } from '../../../shared/ui/States';
import { itemsOfShop, shopsByDistance } from '../../catalog/catalog';
import { LocationPicker } from '../../catalog/components/LocationPicker';
import { SearchBar } from '../../catalog/components/SearchBar';
import { ShopCard } from '../../catalog/components/ShopCard';
import { ShopLogo } from '../../catalog/components/Placeholders';
import { DiscoveryMap } from '../components/DiscoveryMap';
import { paths, searchPath } from '../../../shared/routing/paths';

const RADII = [5, 10, 25] as const;

/** Explore map (design.md 12.3) with a list alternative (PRD DISC-10). */
export function ExplorePage() {
  const navigate = useNavigate();
  const { location } = useLocationContext();
  const [radius, setRadius] = useState<number>(25);
  const [view, setView] = useState<'map' | 'list'>('map');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const results = shopsByDistance(location, radius);
  const selected = results.find((r) => r.shop.id === selectedId) ?? null;
  const search = (text: string) => void navigate(text ? searchPath({ q: text }) : paths.search);

  const controls = (
    <div className="flex flex-col gap-2">
      <SearchBar floating={view === 'map'} onSearch={search} />
      <div className="flex items-center gap-2">
        <div className="scrollbar-none flex min-w-0 flex-1 items-center gap-2 overflow-x-auto" role="group" aria-label="Search radius">
          {RADII.map((km) => (
            <Chip
              key={km}
              selected={radius === km}
              onClick={() => setRadius(km)}
              className={view === 'map' ? 'glass-panel border-white/80' : undefined}
            >
              Within {km} km
            </Chip>
          ))}
        </div>
        <IconButton
          tone={view === 'map' ? 'glass' : 'surface'}
          label={view === 'map' ? 'Show as list' : 'Show on map'}
          icon={view === 'map' ? <List className="size-5" aria-hidden /> : <MapIcon className="size-5" aria-hidden />}
          onClick={() => setView(view === 'map' ? 'list' : 'map')}
        />
      </div>
    </div>
  );

  if (view === 'list') {
    return (
      <div className="page pb-32 pt-5 md:pb-16 md:pt-8">
        <h1 className="text-h3 font-bold tracking-tight">Shops near {location.label}</h1>
        <LocationPicker className="md:hidden" />
        <div className="mt-4">{controls}</div>
        <p className="mt-4 text-caption text-ink-soft" aria-live="polite">
          {results.length} {results.length === 1 ? 'shop' : 'shops'} within {radius} km
        </p>
        {results.length === 0 ? (
          <EmptyState pose="searching" title="Nothing nearby yet." description="Try a wider search area." />
        ) : (
          <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {results.map(({ shop, km }) => (
              <ShopCard key={shop.id} shop={shop} km={km} />
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="relative h-[100dvh] md:h-[calc(100dvh-4.5rem)]">
      <h1 className="sr-only">Explore shops on the map</h1>
      <div className="absolute inset-0">
        <DiscoveryMap
          shops={results.map((r) => r.shop)}
          selectedId={selectedId}
          onSelect={(id) => setSelectedId(id === selectedId ? null : id)}
          className="size-full"
        />
      </div>
      <div className="absolute inset-x-0 top-0 z-30 pt-[max(12px,env(safe-area-inset-top))]">
        <div className="page md:max-w-xl md:mx-0 md:ml-[max(var(--page-gutter),calc((100vw-var(--content-max))/2+var(--page-gutter)))]">
          {controls}
          <p className="glass-panel mt-2 inline-flex rounded-full px-3 py-1 text-caption font-medium text-ink" aria-live="polite">
            {results.length} {results.length === 1 ? 'shop' : 'shops'} within {radius} km
          </p>
        </div>
      </div>

      {selected && (
        <div className="absolute inset-x-3 bottom-32 z-30 mx-auto max-w-md md:bottom-10">
          <article className="glass-panel relative flex items-center gap-3 rounded-xl p-3 animate-rise">
            <ShopLogo shop={selected.shop} className="size-16 rounded-lg text-h4" />
            <div className="min-w-0 flex-1">
              <h2 className="truncate text-body-lg font-semibold">{selected.shop.name}</h2>
              <p className="truncate text-caption text-ink-soft">{selected.shop.area}</p>
              <p className="tabular mt-1 flex items-center gap-3 text-caption text-ink-soft">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="size-3.5" aria-hidden />
                  {formatDistance(selected.km)}
                </span>
                {selected.shop.rating && (
                  <span className="inline-flex items-center gap-1">
                    <Star className="size-3.5 fill-accent text-accent" aria-hidden />
                    {selected.shop.rating.average}
                  </span>
                )}
                <span>{itemsOfShop(selected.shop.id).length} items</span>
              </p>
            </div>
            <Link
              to={paths.shop(selected.shop.id)}
              aria-label={`View ${selected.shop.name}`}
              className={cx('clay-button grid size-11 shrink-0 place-items-center rounded-md')}
            >
              <ArrowRight className="size-5" aria-hidden />
            </Link>
            <button
              type="button"
              onClick={() => setSelectedId(null)}
              aria-label="Close shop preview"
              className="absolute -top-3 right-3 grid size-8 place-items-center rounded-full border border-line bg-surface text-ink-soft shadow-card"
            >
              <X className="size-4" aria-hidden />
            </button>
          </article>
        </div>
      )}
    </div>
  );
}
