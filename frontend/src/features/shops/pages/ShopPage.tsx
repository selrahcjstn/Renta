import { Clock, MapPin, MessageCircle, Star, Store, UserRound } from 'lucide-react';
import { useState } from 'react';
import { useParams } from 'react-router';
import { useLocationContext } from '../../../shared/location/LocationProvider';
import { formatDate, formatDistance } from '../../../shared/lib/format';
import { cx } from '../../../shared/lib/cx';
import { BackButton } from '../../../shared/ui/BackLink';
import { ButtonLink } from '../../../shared/ui/Button';
import { EmptyState } from '../../../shared/ui/States';
import { conversationForShop, getShop, itemsOfShop, shopDistance } from '../../catalog/catalog';
import { ItemCard } from '../../catalog/components/ItemCard';
import { ShopCover, ShopLogo } from '../../catalog/components/Placeholders';
import { NotFoundPage } from '../../../shared/pages/NotFoundPage';
import { paths } from '../../../shared/routing/paths';

const TABS = ['Items', 'Reviews', 'About'] as const;
type Tab = (typeof TABS)[number];

/** Shop profile (design.md 12.5). Only real trust signals: no invented verification badges. */
export function ShopPage() {
  const { id = '' } = useParams();
  const { location } = useLocationContext();
  const [tab, setTab] = useState<Tab>('Items');
  const shop = getShop(id);
  if (!shop) return <NotFoundPage />;

  const items = itemsOfShop(shop.id);
  const km = shopDistance(shop, location);
  const conversation = conversationForShop(shop.id);

  return (
    <div className="md:page md:pt-6">
      <div className="relative">
        <ShopCover shop={shop} className="h-44 md:h-56 md:rounded-2xl" />
        <BackButton fallback={paths.explore} tone="glass" className="absolute left-4 top-4 md:hidden" />
      </div>

      <div className="page md:px-0">
        <div className="-mt-10 flex items-end gap-4">
          <ShopLogo shop={shop} className="size-20 rounded-xl text-h3 ring-4 ring-canvas" />
        </div>
        <div className="mt-3 flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div>
            <h1 className="text-h2 font-bold tracking-tight">{shop.name}</h1>
            <p className="mt-1 inline-flex items-center gap-1.5 text-body text-ink-soft">
              {shop.providerType === 'business' ? <Store className="size-4" aria-hidden /> : <UserRound className="size-4" aria-hidden />}
              {shop.providerType === 'business' ? 'Rental business' : 'Individual owner'} · {shop.tagline}
            </p>
            <div className="tabular mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-label text-ink-soft">
              <span className="inline-flex items-center gap-1">
                <MapPin className="size-4 text-primary" aria-hidden />
                {shop.area} · {formatDistance(km)} away
              </span>
              {shop.rating ? (
                <span className="inline-flex items-center gap-1">
                  <Star className="size-4 fill-accent text-accent" aria-hidden />
                  <span className="font-semibold text-ink">{shop.rating.average}</span> ({shop.rating.count} reviews)
                </span>
              ) : (
                <span>No reviews yet</span>
              )}
            </div>
          </div>
          <ButtonLink
            to={conversation ? paths.conversation(conversation.id) : paths.messages}
            variant="secondary"
            icon={<MessageCircle className="size-5 text-primary" aria-hidden />}
          >
            Message shop
          </ButtonLink>
        </div>

        <div role="tablist" aria-label="Shop sections" className="mt-6 flex gap-1 border-b border-line">
          {TABS.map((name) => (
            <button
              key={name}
              role="tab"
              type="button"
              id={`tab-${name}`}
              aria-selected={tab === name}
              aria-controls={`panel-${name}`}
              onClick={() => setTab(name)}
              className={cx(
                'relative min-h-12 px-4 text-label font-semibold transition-colors',
                tab === name ? 'text-primary-dark' : 'text-ink-soft hover:text-ink',
              )}
            >
              {name}
              {name === 'Items' && <span className="tabular ml-1.5 text-ink-muted">{items.length}</span>}
              <span className={cx('absolute inset-x-3 -bottom-px h-0.5 rounded-full bg-primary transition-opacity', tab === name ? 'opacity-100' : 'opacity-0')} />
            </button>
          ))}
        </div>

        <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} className="py-5">
          {tab === 'Items' &&
            (items.length === 0 ? (
              <EmptyState title="No items listed yet." description="Check back soon or message the shop." />
            ) : (
              <div className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 lg:grid-cols-3">
                {items.map((item) => (
                  <ItemCard key={item.id} item={item} shop={shop} />
                ))}
              </div>
            ))}
          {tab === 'Reviews' && (
            <EmptyState
              pose="thinking"
              title={shop.rating ? `${shop.rating.average} average from ${shop.rating.count} reviews` : 'No reviews yet'}
              description="Written reviews appear here once renters complete rentals with this shop."
            />
          )}
          {tab === 'About' && (
            <dl className="surface-card grid gap-4 p-5 md:max-w-2xl">
              <div>
                <dt className="text-label font-semibold text-ink-soft">About</dt>
                <dd className="mt-1 text-body-lg">{shop.about}</dd>
              </div>
              <div>
                <dt className="inline-flex items-center gap-1.5 text-label font-semibold text-ink-soft">
                  <Clock className="size-4" aria-hidden /> Hours
                </dt>
                <dd className="mt-1">{shop.hours}</dd>
              </div>
              <div>
                <dt className="inline-flex items-center gap-1.5 text-label font-semibold text-ink-soft">
                  <MapPin className="size-4" aria-hidden /> Location
                </dt>
                <dd className="mt-1">{shop.area}. The exact pickup spot is shared in messages.</dd>
              </div>
              <div>
                <dt className="text-label font-semibold text-ink-soft">On Renta since</dt>
                <dd className="mt-1">{formatDate(shop.joined)}</dd>
              </div>
            </dl>
          )}
        </div>
      </div>
    </div>
  );
}
