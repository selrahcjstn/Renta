import { CalendarOff, ChevronLeft, ChevronRight, Eye, MapPin, Share2, ShieldAlert, Star } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { cx } from '../../../shared/lib/cx';
import { formatDate, formatDistance, formatPeso, formatRate } from '../../../shared/lib/format';
import { mediaUrl } from '../../../shared/lib/media';
import { paths } from '../../../shared/routing/paths';
import type { RateUnit } from '../../../shared/types';
import { BackButton } from '../../../shared/ui/BackLink';
import { IconButton } from '../../../shared/ui/IconButton';
import { PaymentNotice } from '../../../shared/ui/PaymentNotice';
import { StatusChip } from '../../../shared/ui/StatusChip';
import { useToast } from '../../../shared/ui/Toast';
import { ItemThumb } from '../../catalog/components/Placeholders';

export interface ItemDetail {
  id: string;
  name: string;
  categoryName: string | null;
  categorySlug: string;
  description: string;
  rate: string;
  rateUnit: RateUnit;
  deposit: string | null;
  depositTerms: string | null;
  conditions: string[];
  available: boolean;
  photos: string[];
  blocked: { startsAt: string; endsAt: string }[];
  shop: { id: string; name: string; area: string; distanceKm: number | null; rating: { average: string } | null; logo: ReactNode };
  /** Shown to the owner when the item is not public yet. */
  ownerPreview: string | null;
}

/** Item details (design.md 12.6): everything a renter needs before sending a request. */
export function ItemDetailView({ item, actions, report }: { item: ItemDetail; actions: ReactNode; report?: ReactNode }) {
  const toast = useToast();

  async function share() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.show('Link copied.');
    } catch {
      toast.show("Couldn't copy the link. Copy it from the address bar.");
    }
  }

  return (
    <div className="md:page md:grid md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] md:gap-10 md:pt-8">
      <div className="relative">
        <Gallery item={item} />
        <div className="absolute inset-x-4 top-4 z-10 flex justify-between md:hidden">
          <BackButton fallback={paths.search} tone="glass" />
          <IconButton tone="glass" label="Copy link" icon={<Share2 className="size-5" aria-hidden />} onClick={() => void share()} />
        </div>
      </div>

      <div className="page -mt-6 rounded-t-2xl bg-canvas pt-6 md:mt-0 md:px-0 md:pt-0">
        {item.ownerPreview && (
          <p className="mb-4 flex items-center gap-2 rounded-lg bg-lavender-light px-4 py-3 text-body font-medium text-agreement-ink">
            <Eye className="size-4" aria-hidden /> {item.ownerPreview}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <StatusChip status={item.available ? 'AVAILABLE' : 'UNAVAILABLE'} />
          {item.categoryName && <span className="rounded-full bg-surface px-2.5 py-1 text-caption font-semibold text-ink-soft ring-1 ring-line">{item.categoryName}</span>}
        </div>
        <h1 className="mt-3 text-h2 font-bold tracking-tight">{item.name}</h1>
        <p className="tabular mt-2 text-h2 font-bold text-primary">{formatRate(item.rate, item.rateUnit)}</p>
        {item.deposit && (
          <p className="tabular mt-1 text-body text-ink-soft">
            Deposit asked by the owner: <span className="font-semibold text-ink">{formatPeso(item.deposit)}</span> (paid directly, refundable per the owner's terms)
          </p>
        )}

        <Link to={paths.shop(item.shop.id)} className="surface-card group mt-5 flex items-center gap-3 p-3 transition-shadow hover:shadow-floating">
          {item.shop.logo}
          <span className="min-w-0 flex-1">
            <span className="block truncate font-semibold">{item.shop.name}</span>
            <span className="tabular flex items-center gap-3 text-caption text-ink-soft">
              <span className="inline-flex items-center gap-1">
                <MapPin className="size-3.5" aria-hidden />
                {item.shop.area}
                {item.shop.distanceKm !== null && ` · ${formatDistance(item.shop.distanceKm)}`}
              </span>
              {item.shop.rating && (
                <span className="inline-flex items-center gap-1">
                  <Star className="size-3.5 fill-accent text-accent" aria-hidden />
                  {item.shop.rating.average}
                </span>
              )}
            </span>
          </span>
          <ChevronRight className="size-5 text-ink-muted transition-transform group-hover:translate-x-0.5" aria-hidden />
        </Link>

        <section className="mt-6" aria-labelledby="desc-title">
          <h2 id="desc-title" className="text-h4 font-semibold">About this item</h2>
          <p className="mt-2 max-w-prose whitespace-pre-line text-body-lg text-ink-soft">{item.description}</p>
        </section>

        {(item.conditions.length > 0 || item.depositTerms) && (
          <section className="mt-6" aria-labelledby="cond-title">
            <h2 id="cond-title" className="text-h4 font-semibold">Rental conditions</h2>
            <ul className="mt-2 flex flex-col gap-2">
              {item.conditions.map((c) => (
                <li key={c} className="flex items-start gap-2 text-body-lg text-ink-soft">
                  <ShieldAlert className="mt-1 size-4 shrink-0 text-warning" aria-hidden />
                  {c}
                </li>
              ))}
            </ul>
            {item.depositTerms && <p className="mt-3 rounded-lg bg-canvas px-4 py-3 text-body text-ink-soft">{item.depositTerms}</p>}
          </section>
        )}

        {item.blocked.length > 0 && (
          <section className="mt-6" aria-labelledby="blocked-title">
            <h2 id="blocked-title" className="text-h4 font-semibold">Not available on</h2>
            <ul className="mt-2 flex flex-wrap gap-2">
              {item.blocked.map((b) => (
                <li key={b.startsAt} className="inline-flex items-center gap-1.5 rounded-full bg-warning-tint px-3 py-1 text-caption font-semibold text-warning-ink">
                  <CalendarOff className="size-3.5" aria-hidden />
                  {formatDate(b.startsAt)} – {formatDate(b.endsAt)}
                </li>
              ))}
            </ul>
          </section>
        )}

        <PaymentNotice className="mt-6">
          Payment and handover are arranged directly with the owner. Renta records the request and agreement but does not process or verify payments.
        </PaymentNotice>

        {/* Actions: sticky on phones, inline on desktop */}
        <div className="glass-panel fixed inset-x-3 bottom-24 z-30 flex gap-2 rounded-xl p-2 md:static md:mt-6 md:border-0 md:bg-transparent md:p-0 md:shadow-none md:backdrop-blur-none">
          {actions}
        </div>
        {report && <div className="mt-3">{report}</div>}
        <div className="h-24 md:hidden" aria-hidden />
      </div>
    </div>
  );
}

/** The owner's photos with arrows and thumbnails, or the branded placeholder when there are none. */
function Gallery({ item }: { item: ItemDetail }) {
  const [index, setIndex] = useState(0);
  const photos = item.photos;
  if (photos.length === 0) {
    return (
      <div className="relative">
        <ItemThumb categorySlug={item.categorySlug} muted={!item.available} size="lg" className="aspect-square md:aspect-[4/3.4] md:rounded-2xl" />
        <p className="glass-panel absolute bottom-4 right-4 rounded-full px-3 py-1 text-caption font-semibold">No photos yet</p>
      </div>
    );
  }
  const current = Math.min(index, photos.length - 1);
  const go = (by: number) => setIndex((current + by + photos.length) % photos.length);
  return (
    <div>
      <div className="relative aspect-square overflow-hidden bg-canvas md:aspect-[4/3.4] md:rounded-2xl">
        <img src={mediaUrl(photos[current]) ?? ''} alt={`${item.name}, photo ${current + 1} of ${photos.length}`} className={cx('size-full object-cover', !item.available && 'grayscale-[0.5]')} />
        {photos.length > 1 && (
          <>
            <IconButton tone="glass" label="Previous photo" className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full" icon={<ChevronLeft className="size-5" aria-hidden />} onClick={() => go(-1)} />
            <IconButton tone="glass" label="Next photo" className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full" icon={<ChevronRight className="size-5" aria-hidden />} onClick={() => go(1)} />
            <p className="glass-panel tabular absolute bottom-4 right-4 rounded-full px-3 py-1 text-caption font-semibold" aria-live="polite">
              {current + 1} / {photos.length}
            </p>
          </>
        )}
      </div>
      {photos.length > 1 && (
        <ul className="scrollbar-none mt-3 hidden gap-2 overflow-x-auto md:flex" aria-label="Photos">
          {photos.map((photo, i) => (
            <li key={photo}>
              <button
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Show photo ${i + 1}`}
                aria-current={i === current || undefined}
                className={cx('block size-18 overflow-hidden rounded-lg ring-2 transition', i === current ? 'ring-primary' : 'ring-transparent opacity-70 hover:opacity-100')}
              >
                <img src={mediaUrl(photo) ?? ''} alt="" className="size-full object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
