import { ArrowRight, MapPin, Navigation } from 'lucide-react';
import { useId, useMemo, useState } from 'react';
import { Link } from 'react-router';
import mapArt from '../../../assets/map/discovery-map.svg';
import pinSelectedArt from '../../../assets/map/map-pin-selected.svg';
import pinArt from '../../../assets/map/map-pin.svg';
import { ITEMS, SHOPS } from '../demo-data';
import { cx } from '../../../shared/lib/cx';
import { formatDistance, formatRate } from '../../../shared/lib/format';
import { distanceKm } from '../../../shared/lib/geo';
import { MANUAL_PLACES } from '../../../shared/location/LocationProvider';
import { paths, searchPath } from '../../../shared/routing/paths';
import { CategoryIcon } from '../../../shared/ui/CategoryIcon';
import { iconForCategory } from '../../catalog/components/Placeholders';
import { Reveal, SectionIntro } from './Reveal';

const CATEGORIES = [
  { slug: null, name: 'Everything' },
  { slug: 'cameras', name: 'Cameras' },
  { slug: 'outdoor', name: 'Outdoor' },
  { slug: 'tools', name: 'Tools' },
  { slug: 'events', name: 'Events' },
  { slug: 'electronics', name: 'Electronics' },
] as const;

const BOUNDS = { north: 14.95, south: 14.8, west: 120.73, east: 120.92 };
const project = (lat: number, lng: number) => ({
  left: `${((lng - BOUNDS.west) / (BOUNDS.east - BOUNDS.west)) * 100}%`,
  top: `${((BOUNDS.north - lat) / (BOUNDS.north - BOUNDS.south)) * 100}%`,
});

/** A live, filterable taste of discovery, on example shops (the app itself shows real ones). */
export function DiscoverDemo() {
  const sliderId = useId();
  const [category, setCategory] = useState<string | null>(null);
  const [radius, setRadius] = useState(10);
  const [hovered, setHovered] = useState<string | null>(null);
  const origin = MANUAL_PLACES[0]!;

  const results = useMemo(
    () =>
      ITEMS.filter((i) => i.status === 'active' && (!category || i.categorySlug === category))
        .map((item) => {
          const shop = SHOPS.find((s) => s.id === item.shopId)!;
          return { item, shop, km: distanceKm(origin, { lat: shop.lat, lng: shop.lng }) };
        })
        .filter((r) => r.km <= radius)
        .sort((a, b) => a.km - b.km),
    [category, radius, origin],
  );
  const shopIds = new Set(results.map((r) => r.shop.id));

  return (
    <section id="discover" className="relative scroll-mt-24 py-20 md:py-28" aria-labelledby="discover-title">
      <div className="mx-auto max-w-6xl px-[var(--page-gutter)]">
        <SectionIntro
          eyebrow="Try it"
          title={<span id="discover-title">See what’s near you, <span className="text-gradient">live.</span></span>}
          text="Pick a category and stretch the radius. This demo uses example shops around Malolos, Bulacan. In the app you’ll see real shops near you."
        />

        <Reveal className="mt-12 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]" delay={100}>
          {/* Controls + results */}
          <div className="surface-card flex flex-col rounded-2xl p-5 md:p-6">
            <div className="flex flex-wrap gap-2" role="group" aria-label="Category">
              {CATEGORIES.map((c) => {
                const selected = category === c.slug;
                return (
                  <button
                    key={c.name}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setCategory(c.slug)}
                    className={cx(
                      'inline-flex min-h-10 items-center gap-2 rounded-full border px-3.5 text-label font-semibold transition-all duration-200',
                      selected ? 'border-transparent bg-ink text-white shadow-[0_8px_18px_-8px_rgba(39,36,43,0.6)]' : 'border-line bg-surface text-ink-soft hover:text-ink',
                    )}
                  >
                    {c.slug && <CategoryIcon name={iconForCategory(c.slug)} className="size-4" />}
                    {c.name}
                  </button>
                );
              })}
            </div>

            <div className="mt-6">
              <div className="flex items-center justify-between">
                <label htmlFor={sliderId} className="text-label font-semibold text-ink">
                  Search radius
                </label>
                <span className="tabular rounded-full bg-primary-tint px-2.5 py-0.5 text-label font-bold text-primary-dark">{radius} km</span>
              </div>
              <input
                id={sliderId}
                type="range"
                min={1}
                max={25}
                value={radius}
                onChange={(e) => setRadius(Number(e.target.value))}
                className="mt-3 h-2 w-full cursor-pointer accent-primary"
              />
              <p className="mt-2 flex items-center gap-1.5 text-caption text-ink-soft">
                <Navigation className="size-3.5" aria-hidden /> From {origin.label}
              </p>
            </div>

            <p className="mt-6 text-label text-ink-soft" aria-live="polite">
              <span className="tabular font-bold text-ink">{results.length}</span> {results.length === 1 ? 'item' : 'items'} within {radius} km
            </p>
            <ul className="mt-3 flex flex-col gap-2">
              {results.slice(0, 4).map(({ item, shop, km }) => (
                <li key={item.id}>
                  <Link
                    to={searchPath({ category: item.categorySlug })}
                    onMouseEnter={() => setHovered(shop.id)}
                    onMouseLeave={() => setHovered(null)}
                    onFocus={() => setHovered(shop.id)}
                    onBlur={() => setHovered(null)}
                    className="group flex items-center gap-3 rounded-xl border border-transparent p-2 transition-all hover:border-line hover:bg-canvas hover:shadow-card animate-rise"
                  >
                    <span className="clay-panel grid size-12 shrink-0 place-items-center rounded-lg text-primary">
                      <CategoryIcon name={iconForCategory(item.categorySlug)} className="size-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-body font-semibold text-ink">{item.name}</span>
                      <span className="tabular flex items-center gap-1 text-caption text-ink-soft">
                        <MapPin className="size-3" aria-hidden /> {shop.name} · {formatDistance(km)}
                      </span>
                    </span>
                    <span className="tabular shrink-0 text-label font-bold text-primary">{formatRate(item.rate, item.rateUnit)}</span>
                  </Link>
                </li>
              ))}
              {results.length === 0 && (
                <li className="rounded-xl bg-canvas p-4 text-body text-ink-soft">Nothing nearby yet. Try a wider search area.</li>
              )}
            </ul>
            <Link to={paths.explore} className="mt-auto inline-flex items-center gap-1.5 pt-5 text-label font-semibold text-primary-dark hover:underline">
              Open the full map <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>

          {/* Map */}
          <div className="relative min-h-80 overflow-hidden rounded-2xl border border-white shadow-floating">
            <img src={mapArt} alt="" className="absolute inset-0 size-full object-fill" />
            <div
              className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-primary/30 bg-primary/5 transition-all duration-500 ease-standard"
              style={{
                ...project(origin.lat, origin.lng),
                width: `${(radius / 21) * 100}%`,
                aspectRatio: '1 / 1.25',
              }}
              aria-hidden
            />
            <span className="absolute size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white bg-[#5b7cfa] shadow-[0_0_0_8px_rgba(91,124,250,0.18)]" style={project(origin.lat, origin.lng)} aria-hidden />
            {SHOPS.map((shop) => {
              const inRange = shopIds.has(shop.id);
              const hot = hovered === shop.id;
              return (
                <img
                  key={shop.id}
                  src={hot ? pinSelectedArt : pinArt}
                  alt=""
                  className={cx(
                    'absolute -translate-x-1/2 -translate-y-full drop-shadow-[0_8px_10px_rgba(201,47,58,0.35)] transition-all duration-300 ease-bounce',
                    hot ? 'z-10 size-14' : 'size-10',
                    !inRange && 'opacity-25 grayscale',
                  )}
                  style={project(shop.lat, shop.lng)}
                />
              );
            })}
            <div className="glass-panel absolute inset-x-3 bottom-3 flex items-center justify-between rounded-xl px-4 py-3">
              <span className="text-label font-semibold text-ink">
                {shopIds.size} of {SHOPS.length} shops in range
              </span>
              <span className="text-micro text-ink-soft">Illustrative map</span>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

export function CategoryMarquee() {
  const items = ['Cameras', 'Camping gear', 'Power tools', 'Party speakers', 'Laptops', 'Drones', 'Costumes', 'Bikes', 'Projectors', 'Pressure washers'];
  return (
    <div className="marquee-mask overflow-hidden border-y border-white/80 bg-white/50 py-4" aria-hidden>
      <div className="marquee flex w-max gap-10 whitespace-nowrap">
        {[...items, ...items].map((label, i) => (
          <span key={i} className="flex items-center gap-10 text-h4 font-semibold tracking-tight text-ink-muted">
            {label}
            <span className="size-1.5 rounded-full bg-peach" />
          </span>
        ))}
      </div>
    </div>
  );
}
