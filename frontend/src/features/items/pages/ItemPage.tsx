import { CalendarCheck, ChevronRight, MapPin, MessageCircle, Share2, ShieldAlert, Star } from 'lucide-react';
import { Link, useParams } from 'react-router';
import { useLocationContext } from '../../../shared/location/LocationProvider';
import { formatDistance, formatPeso, formatRate } from '../../../shared/lib/format';
import { NotFoundPage } from '../../../shared/pages/NotFoundPage';
import { BackButton } from '../../../shared/ui/BackLink';
import { Button, ButtonLink } from '../../../shared/ui/Button';
import { IconButton } from '../../../shared/ui/IconButton';
import { PaymentNotice } from '../../../shared/ui/PaymentNotice';
import { StatusChip } from '../../../shared/ui/StatusChip';
import { useToast } from '../../../shared/ui/Toast';
import { useCategories } from '../../catalog/api/categories';
import { conversationForShop, getItem, getShop, shopDistance } from '../../catalog/catalog';
import { ItemThumb, ShopLogo } from '../../catalog/components/Placeholders';
import { paths } from '../../../shared/routing/paths';

/** Item details (design.md 12.6): everything a renter needs before sending a request. */
export function ItemPage() {
  const { id = '' } = useParams();
  const { location } = useLocationContext();
  const toast = useToast();
  const categories = useCategories();
  const item = getItem(id);
  const shop = item && getShop(item.shopId);
  if (!item || !shop) return <NotFoundPage />;

  const available = item.status === 'active';
  const category = categories.data?.find((c) => c.slug === item.categorySlug);
  const conversation = conversationForShop(shop.id);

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
      {/* Gallery */}
      <div className="relative">
        <ItemThumb categorySlug={item.categorySlug} muted={!available} size="lg" className="aspect-square md:aspect-[4/3.4] md:rounded-2xl" />
        <div className="absolute inset-x-4 top-4 flex justify-between md:hidden">
          <BackButton fallback={paths.search} tone="glass" />
          <IconButton tone="glass" label="Copy link" icon={<Share2 className="size-5" aria-hidden />} onClick={() => void share()} />
        </div>
        <p className="glass-panel absolute bottom-4 right-4 rounded-full px-3 py-1 text-caption font-semibold">
          No photos yet
        </p>
      </div>

      <div className="page -mt-6 rounded-t-2xl bg-canvas pt-6 md:mt-0 md:px-0 md:pt-0">
        <div className="flex flex-wrap items-center gap-2">
          <StatusChip status={available ? 'AVAILABLE' : 'UNAVAILABLE'} />
          {category && <span className="rounded-full bg-surface px-2.5 py-1 text-caption font-semibold text-ink-soft ring-1 ring-line">{category.name}</span>}
        </div>
        <h1 className="mt-3 text-h2 font-bold tracking-tight">{item.name}</h1>
        <p className="tabular mt-2 text-h2 font-bold text-primary">{formatRate(item.rate, item.rateUnit)}</p>
        {item.deposit && (
          <p className="tabular mt-1 text-body text-ink-soft">
            Deposit asked by the owner: <span className="font-semibold text-ink">{formatPeso(item.deposit)}</span> (paid directly, refundable per the owner's terms)
          </p>
        )}

        <Link to={paths.shop(shop.id)} className="surface-card group mt-5 flex items-center gap-3 p-3 transition-shadow hover:shadow-floating">
          <ShopLogo shop={shop} className="size-12 rounded-md text-body-lg" />
          <span className="min-w-0 flex-1">
            <span className="block truncate font-semibold">{shop.name}</span>
            <span className="tabular flex items-center gap-3 text-caption text-ink-soft">
              <span className="inline-flex items-center gap-1">
                <MapPin className="size-3.5" aria-hidden />
                {shop.area} · {formatDistance(shopDistance(shop, location))}
              </span>
              {shop.rating && (
                <span className="inline-flex items-center gap-1">
                  <Star className="size-3.5 fill-accent text-accent" aria-hidden />
                  {shop.rating.average}
                </span>
              )}
            </span>
          </span>
          <ChevronRight className="size-5 text-ink-muted transition-transform group-hover:translate-x-0.5" aria-hidden />
        </Link>

        <section className="mt-6" aria-labelledby="desc-title">
          <h2 id="desc-title" className="text-h4 font-semibold">About this item</h2>
          <p className="mt-2 max-w-prose text-body-lg text-ink-soft">{item.description}</p>
        </section>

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
        </section>

        <PaymentNotice className="mt-6">
          Payment and handover are arranged directly with the owner. Renta records the request and agreement but does not process or verify payments.
        </PaymentNotice>

        {/* Actions: sticky on phones, inline on desktop */}
        <div className="glass-panel fixed inset-x-3 bottom-24 z-30 flex gap-2 rounded-xl p-2 md:static md:mt-6 md:border-0 md:bg-transparent md:p-0 md:shadow-none md:backdrop-blur-none">
          <ButtonLink
            to={conversation ? paths.conversation(conversation.id) : paths.messages}
            variant="secondary"
            className="min-w-0 flex-1 px-3 max-md:text-body"
            icon={<MessageCircle className="size-5 text-primary" aria-hidden />}
          >
            Message owner
          </ButtonLink>
          {available ? (
            <ButtonLink to={paths.requestItem(item.id)} className="min-w-0 flex-[1.2] px-3 max-md:text-body" icon={<CalendarCheck className="size-5" aria-hidden />}>
              Rent request
            </ButtonLink>
          ) : (
            <Button disabled className="min-w-0 flex-[1.2] px-3 max-md:text-body">
              Not available
            </Button>
          )}
        </div>
        <div className="h-24 md:hidden" aria-hidden />
      </div>
    </div>
  );
}
