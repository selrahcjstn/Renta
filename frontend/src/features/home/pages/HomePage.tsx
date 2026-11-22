import { ArrowRight, Map as MapIcon } from 'lucide-react';
import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router';
import { PipAvatar, PipMascot } from '../../../shared/brand/PipMascot';
import { useLocationContext } from '../../../shared/location/LocationProvider';
import { ButtonLink } from '../../../shared/ui/Button';
import { SectionHeader } from '../../../shared/ui/SectionHeader';
import { EmptyState, ErrorState, Skeleton } from '../../../shared/ui/States';
import { cardAsItem, shopPin } from '../../catalog/adapters';
import { useItemSearch, useShopSearch } from '../../catalog/api/discovery';
import { CategoryChips } from '../../catalog/components/CategoryChips';
import { ItemCard } from '../../catalog/components/ItemCard';
import { LocationPicker } from '../../catalog/components/LocationPicker';
import { SearchBar } from '../../catalog/components/SearchBar';
import { ShopCard } from '../../catalog/components/ShopCard';
import { DiscoveryMap } from '../../explore/components/DiscoveryMap';
import { NotificationBell } from '../../notifications/components/NotificationBell';
import { paths, searchPath } from '../../../shared/routing/paths';

const NEARBY_KM = 25;

function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

/** Home / discovery (design.md 12.2): local discovery is the primary action. */
export function HomePage() {
  const navigate = useNavigate();
  const { location } = useLocationContext();
  const nearby = useShopSearch({ radiusKm: NEARBY_KM, pageSize: 8 }, location);
  const recent = useItemSearch({ sort: 'newest', pageSize: 6 }, location);
  const shops = nearby.data?.results;
  const recentItems = recent.data?.pages[0]?.results;
  const pins = useMemo(() => (shops ?? []).map(shopPin), [shops]);

  const search = (text: string, category?: string | null) => {
    void navigate(searchPath({ q: text, category }));
  };

  return (
    <div className="page pt-5 md:pt-8">
      {/* Greeting with Pip on a small clay stage */}
      <section className="flex items-center gap-3">
        <span className="clay-panel grid size-14 shrink-0 place-items-center rounded-lg">
          <PipAvatar pose="default" className="w-12" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-caption text-ink-soft">{greeting()}</p>
          <h1 className="text-h3 font-bold tracking-tight">What do you need today?</h1>
        </div>
        {/* Phones have no header, so the bell sits here; the desktop header has its own. */}
        <NotificationBell className="md:hidden" />
      </section>

      <div className="mt-3 md:hidden">
        <LocationPicker />
      </div>

      {/* Hero search on a soft discovery gradient */}
      <section className="relative mt-4 overflow-hidden rounded-2xl bg-discovery p-5 md:mt-6 md:p-8">
        <div className="pointer-events-none absolute -right-10 -top-14 size-56 rounded-full bg-lavender/50 blur-3xl" aria-hidden />
        <div className="relative md:max-w-xl">
          <p className="text-label font-semibold text-primary-dark">Rent smarter. Live better.</p>
          <h2 className="mt-1 text-h2 font-bold tracking-tight md:text-h1">Rent anything, near you.</h2>
          <SearchBar floating className="mt-4" onSearch={(text) => search(text)} onFilters={() => search('')} />
        </div>
        <PipMascot pose="discovering" className="pointer-events-none absolute -bottom-3 right-6 hidden w-44 lg:block" />
      </section>

      <section className="mt-6" aria-labelledby="categories-title">
        <h2 id="categories-title" className="sr-only">
          Categories
        </h2>
        <CategoryChips selected={null} onSelect={(slug) => search('', slug)} />
      </section>

      <section className="mt-8" aria-labelledby="nearby-title">
        <SectionHeader id="nearby-title" title="Nearby shops" action={{ to: paths.explore, label: 'See map' }} />
        {nearby.isError ? (
          <ErrorState description="We couldn't load nearby shops." onRetry={() => void nearby.refetch()} />
        ) : !shops ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className={i > 0 ? 'hidden h-48 sm:block' : 'h-48'} />
            ))}
          </div>
        ) : shops.length === 0 ? (
          <EmptyState
            pose="searching"
            title="Nothing nearby yet."
            description="Try a wider search area or pick another location."
            action={<ButtonLink to={paths.explore} variant="secondary">Open the map</ButtonLink>}
          />
        ) : (
          <div className="scrollbar-none -mx-[var(--page-gutter)] flex gap-4 overflow-x-auto px-[var(--page-gutter)] pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-4">
            {shops.map((shop) => (
              <ShopCard key={shop.id} shop={shop} />
            ))}
          </div>
        )}
      </section>

      <section className="mt-8" aria-labelledby="recent-title">
        <SectionHeader id="recent-title" title="Recently added" action={{ to: paths.search, label: 'See all' }} />
        {recent.isError ? (
          <ErrorState description="We couldn't load new listings." onRetry={() => void recent.refetch()} />
        ) : !recentItems ? (
          <div className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-72" />
            ))}
          </div>
        ) : recentItems.length === 0 ? (
          <EmptyState pose="waiting" title="No listings yet." description="New rentals show up here as soon as owners publish them." />
        ) : (
          <div className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 lg:grid-cols-3">
            {recentItems.map((card) => (
              <ItemCard key={card.id} item={cardAsItem(card)} shop={card.shop} km={card.distanceKm ?? undefined} photoUrl={card.coverUrl} />
            ))}
          </div>
        )}
      </section>

      {/* Map preview card with a glass caption */}
      <section className="mt-8" aria-labelledby="map-title">
        <Link to={paths.explore} className="group relative block overflow-hidden rounded-xl border border-line">
          <DiscoveryMap shops={pins} selectedId={null} onSelect={() => undefined} interactive={false} insets={{ top: 36, right: 32, bottom: 96, left: 32 }} className="h-48 md:h-60" />
          <div className="glass-panel absolute inset-x-3 bottom-3 flex items-center gap-3 rounded-lg p-3 md:inset-x-auto md:left-4 md:w-96">
            <span className="grid size-11 place-items-center rounded-md bg-primary text-white">
              <MapIcon className="size-5" aria-hidden />
            </span>
            <span className="flex-1">
              <span id="map-title" className="block font-semibold text-ink">Explore the map</span>
              <span className="text-caption text-ink-soft">See where rental shops are around {location.label}</span>
            </span>
            <ArrowRight className="size-5 text-ink-soft transition-transform group-hover:translate-x-1" aria-hidden />
          </div>
        </Link>
      </section>
    </div>
  );
}
