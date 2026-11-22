import { Clock, Mail, MapPin, MessageCircle, Pause, Phone, Star, Store, UserRound } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { formatDate, formatDistance } from '../../../shared/lib/format';
import { cx } from '../../../shared/lib/cx';
import { paths } from '../../../shared/routing/paths';
import { BackButton } from '../../../shared/ui/BackLink';
import { ButtonLink } from '../../../shared/ui/Button';
import { EmptyState } from '../../../shared/ui/States';

const TABS = ['Items', 'Reviews', 'About'] as const;
type Tab = (typeof TABS)[number];

export interface ShopProfile {
  name: string;
  providerType: 'individual' | 'business';
  tagline: string | null;
  area: string;
  distanceKm: number | null;
  rating: { average: string; count: number } | null;
  about: string | null;
  hours: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  joined: string;
  /** Shown to the owner when their shop is paused. */
  paused: boolean;
}

interface ShopProfileViewProps {
  shop: ShopProfile;
  cover: ReactNode;
  logo: ReactNode;
  itemCount: number;
  items: ReactNode;
  /** Where "Message shop" goes; omitted while messaging is not available for this shop. */
  messageTo?: string;
  /** The written reviews; the summary placeholder is shown without them. */
  reviews?: ReactNode;
  /** A report link, for visitors who are not the owner. */
  report?: ReactNode;
}

/** Shop profile (design.md 12.5). Only real trust signals: no invented verification badges. */
export function ShopProfileView({ shop, cover, logo, itemCount, items, messageTo, reviews, report }: ShopProfileViewProps) {
  const [tab, setTab] = useState<Tab>('Items');
  return (
    <div className="md:page md:pt-6">
      <div className="relative">
        {cover}
        <BackButton fallback={paths.explore} tone="glass" className="absolute left-4 top-4 md:hidden" />
      </div>

      <div className="page md:px-0">
        {shop.paused && (
          <p className="mt-4 flex items-center gap-2 rounded-lg bg-warning-tint px-4 py-3 text-body font-medium text-warning-ink">
            <Pause className="size-4" aria-hidden /> Your shop is paused. Only you can see this page.
          </p>
        )}
        {/* Its own layer, so the logo sits on top of the cover it overlaps. */}
        <div className="relative z-10 -mt-10 flex items-end gap-4">{logo}</div>
        <div className="mt-3 flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div>
            <h1 className="text-h2 font-bold tracking-tight">{shop.name}</h1>
            <p className="mt-1 inline-flex items-center gap-1.5 text-body text-ink-soft">
              {shop.providerType === 'business' ? <Store className="size-4" aria-hidden /> : <UserRound className="size-4" aria-hidden />}
              {shop.providerType === 'business' ? 'Rental business' : 'Individual owner'}
              {shop.tagline && ` · ${shop.tagline}`}
            </p>
            <div className="tabular mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-label text-ink-soft">
              <span className="inline-flex items-center gap-1">
                <MapPin className="size-4 text-primary" aria-hidden />
                {shop.area}
                {shop.distanceKm !== null && ` · ${formatDistance(shop.distanceKm)} away`}
              </span>
              {shop.rating ? (
                <span className="inline-flex items-center gap-1">
                  <Star className="size-4 fill-accent text-accent" aria-hidden />
                  <span className="font-semibold text-ink">{shop.rating.average}</span> ({shop.rating.count} {shop.rating.count === 1 ? 'review' : 'reviews'})
                </span>
              ) : (
                <span>No reviews yet</span>
              )}
            </div>
          </div>
          {messageTo && (
            <ButtonLink to={messageTo} variant="secondary" icon={<MessageCircle className="size-5 text-primary" aria-hidden />}>
              Message shop
            </ButtonLink>
          )}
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
              className={cx('relative min-h-12 px-4 text-label font-semibold transition-colors', tab === name ? 'text-primary-dark' : 'text-ink-soft hover:text-ink')}
            >
              {name}
              {name === 'Items' && <span className="tabular ml-1.5 text-ink-muted">{itemCount}</span>}
              <span className={cx('absolute inset-x-3 -bottom-px h-0.5 rounded-full bg-primary transition-opacity', tab === name ? 'opacity-100' : 'opacity-0')} />
            </button>
          ))}
        </div>

        <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} className="py-5">
          {tab === 'Items' && items}
          {tab === 'Reviews' && reviews}
          {tab === 'Reviews' && !reviews && (
            <EmptyState
              pose="thinking"
              title={shop.rating ? `${shop.rating.average} average from ${shop.rating.count} ${shop.rating.count === 1 ? 'review' : 'reviews'}` : 'No reviews yet'}
              description="Written reviews appear here once renters complete rentals with this shop."
            />
          )}
          {tab === 'About' && (
            <dl className="surface-card grid gap-4 p-5 md:max-w-2xl">
              <Detail label="About" value={shop.about ?? 'The owner has not added a description yet.'} />
              <Detail icon={<Clock className="size-4" aria-hidden />} label="Hours" value={shop.hours ?? 'Ask the owner.'} />
              <Detail icon={<MapPin className="size-4" aria-hidden />} label="Location" value={`${shop.area}. The exact pickup spot is arranged with the owner.`} />
              {shop.contactEmail && <Detail icon={<Mail className="size-4" aria-hidden />} label="Email" value={shop.contactEmail} />}
              {shop.contactPhone && <Detail icon={<Phone className="size-4" aria-hidden />} label="Phone" value={shop.contactPhone} />}
              <Detail label="On Renta since" value={formatDate(shop.joined)} />
            </dl>
          )}
          {tab === 'About' && report && <div className="mt-3">{report}</div>}
        </div>
      </div>
    </div>
  );
}

function Detail({ label, value, icon }: { label: string; value: string; icon?: ReactNode }) {
  return (
    <div>
      <dt className="inline-flex items-center gap-1.5 text-label font-semibold text-ink-soft">
        {icon} {label}
      </dt>
      <dd className="mt-1 text-body-lg">{value}</dd>
    </div>
  );
}
