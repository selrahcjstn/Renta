import { ArrowRight, List, Map as MapIcon, MapPin, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { useLocationContext } from '../../../shared/location/LocationProvider';
import { formatDistance } from '../../../shared/lib/format';
import { useMediaQuery } from '../../../shared/lib/use-media-query';
import { paths, searchPath } from '../../../shared/routing/paths';
import { Chip } from '../../../shared/ui/Chip';
import { IconButton } from '../../../shared/ui/IconButton';
import { EmptyState, ErrorState, Skeleton } from '../../../shared/ui/States';
import { shopPin } from '../../catalog/adapters';
import { useShopSearch } from '../../catalog/api/discovery';
import { LocationPicker } from '../../catalog/components/LocationPicker';
import { SearchBar } from '../../catalog/components/SearchBar';
import { ShopCard } from '../../catalog/components/ShopCard';
import { ShopBadge } from '../../owner/components/ShopBadge';
import { DiscoveryMap } from '../components/DiscoveryMap';
import type { Insets, MapShop } from '../components/map-props';

const RADII = [5, 10, 25] as const;
/** Every pin within the widest radius fits in one request (the API's largest page). */
const MAP_PAGE_SIZE = 48;

/** Explore map (design.md 12.3) with a list alternative (PRD DISC-10). */
export function ExplorePage() {
  const navigate = useNavigate();
  const { location } = useLocationContext();
  const [radius, setRadius] = useState<number>(25);
  const [view, setView] = useState<'map' | 'list'>('map');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const query = useShopSearch({ radiusKm: radius, pageSize: MAP_PAGE_SIZE }, location);
  const results = query.data?.results;
  const total = query.data?.total ?? 0;
  const pins = useMemo(() => (results ?? []).map(shopPin), [results]);
  const selected = results?.find((shop) => shop.id === selectedId) ?? null;
  const search = (text: string) => void navigate(text ? searchPath({ q: text }) : paths.search);
  const count = query.isError
    ? "Couldn't load shops"
    : !results
      ? 'Finding shops…'
      : `${total} ${total === 1 ? 'shop' : 'shops'} within ${radius} km`;

  const chips = (
    <div className="scrollbar-none flex min-w-0 flex-1 items-center gap-2 overflow-x-auto" role="group" aria-label="Search radius">
      {RADII.map((km) => (
        <Chip key={km} selected={radius === km} onClick={() => setRadius(km)} className="px-3.5">
          {km} km
        </Chip>
      ))}
    </div>
  );

  if (view === 'list') {
    return (
      <div className="page pb-32 pt-5 md:pb-16 md:pt-8">
        <h1 className="text-h3 font-bold tracking-tight">Shops near {location.label}</h1>
        <LocationPicker className="md:hidden" />
        <SearchBar onSearch={search} className="mt-4" />
        <div className="mt-3 flex items-center gap-2">
          {chips}
          <IconButton label="Show on map" icon={<MapIcon className="size-5" aria-hidden />} onClick={() => setView('map')} />
        </div>
        <p className="mt-4 text-caption text-ink-soft" aria-live="polite">
          {count}
        </p>
        {query.isError ? (
          <ErrorState className="mt-3" description="We couldn't load nearby shops." onRetry={() => void query.refetch()} />
        ) : !results ? (
          <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-48" />
            ))}
          </div>
        ) : results.length === 0 ? (
          <EmptyState pose="searching" title="Nothing nearby yet." description="Try a wider search area." />
        ) : (
          <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {results.map((shop) => (
              <ShopCard key={shop.id} shop={shop} />
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <MapView
      count={count}
      chips={chips}
      onSearch={search}
      onList={() => setView('list')}
      shops={pins}
      selectedId={selectedId}
      onSelect={(id) => setSelectedId(id === selectedId ? null : id)}
      preview={
        selected && (
          <article className="glass-panel relative flex items-center gap-3 rounded-xl p-3 animate-rise">
            <ShopBadge name={selected.name} logoUrl={selected.logoUrl} className="size-16 rounded-lg text-h4" />
            <div className="min-w-0 flex-1">
              <h2 className="truncate text-body-lg font-semibold">{selected.name}</h2>
              <p className="truncate text-caption text-ink-soft">{selected.area}</p>
              <p className="tabular mt-1 flex items-center gap-3 text-caption text-ink-soft">
                {selected.distanceKm !== null && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="size-3.5" aria-hidden />
                    {formatDistance(selected.distanceKm)}
                  </span>
                )}
                <span>
                  {selected.activeListings} {selected.activeListings === 1 ? 'item' : 'items'}
                </span>
              </p>
            </div>
            <Link to={paths.shop(selected.id)} aria-label={`View ${selected.name}`} className="clay-button grid size-11 shrink-0 place-items-center rounded-md">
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
        )
      }
    />
  );
}

interface MapViewProps {
  count: string;
  chips: ReactNode;
  onSearch: (text: string) => void;
  onList: () => void;
  shops: MapShop[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  preview: ReactNode;
}

/**
 * Full-screen map with one floating glass card of controls. The card is measured, and the map
 * keeps every pin clear of it (and of the bottom navigation on phones), at any window size.
 */
function MapView({ count, chips, onSearch, onList, shops, selectedId, onSelect, preview }: MapViewProps) {
  const card = useRef<HTMLDivElement>(null);
  const desktop = useMediaQuery('(min-width: 768px)');
  const [insets, setInsets] = useState<Insets>({ top: 200, right: 24, bottom: 120, left: 24 });

  useEffect(() => {
    const element = card.current;
    if (!element) return;
    const measure = () => {
      const box = element.getBoundingClientRect();
      const parentTop = element.offsetParent?.getBoundingClientRect().top ?? 0;
      // Pins stay below the card, left of the zoom buttons and above the phone navigation.
      setInsets({ top: Math.round(box.bottom - parentTop) + 16, right: 64, bottom: desktop ? 40 : 116, left: 24 });
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [desktop]);

  return (
    <div className="relative h-[100dvh] md:h-[calc(100dvh-4.5rem)]">
      <h1 className="sr-only">Explore shops on the map</h1>
      <div className="absolute inset-0">
        <DiscoveryMap shops={shops} selectedId={selectedId} onSelect={onSelect} insets={insets} className="size-full" />
      </div>

      <div className="pointer-events-none absolute inset-x-0 top-0 z-30 pt-[max(12px,env(safe-area-inset-top))]">
        <div className="page">
          {/* Stacked on phones; one row from tablet width up, so the card covers as little map as possible. */}
          <div ref={card} className="glass-panel pointer-events-auto w-full rounded-2xl p-2.5 md:max-w-[760px]">
            <div className="flex flex-col gap-2.5 md:flex-row md:items-center">
              <SearchBar onSearch={onSearch} className="h-12 shadow-none md:min-w-[220px] md:flex-1" />
              <div className="flex items-center gap-2">
                {chips}
                <span className="h-6 w-px shrink-0 bg-line" aria-hidden />
                <IconButton tone="plain" label="Show as list" icon={<List className="size-5" aria-hidden />} onClick={onList} />
              </div>
            </div>
            <p className="mt-1.5 flex items-center gap-1.5 px-1.5 text-caption font-medium text-ink-soft" aria-live="polite">
              <MapPin className="size-3.5 text-primary" aria-hidden /> {count}
            </p>
          </div>
        </div>
      </div>

      {preview && <div className="absolute inset-x-3 bottom-32 z-30 mx-auto max-w-md md:bottom-10">{preview}</div>}
    </div>
  );
}
