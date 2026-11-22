import { CalendarClock, Eye, Inbox, MapPin, Package, Pause, Pencil, Play } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link, Navigate } from 'react-router';
import { PipMascot } from '../../../shared/brand/PipMascot';
import { parseApiError } from '../../../shared/api/errors';
import { cx } from '../../../shared/lib/cx';
import { paths } from '../../../shared/routing/paths';
import { Button, ButtonLink } from '../../../shared/ui/Button';
import { ErrorState } from '../../../shared/ui/States';
import { PageLoader } from '../../../shared/ui/PageLoader';
import { useToast } from '../../../shared/ui/Toast';
import { setShopStatus, useMyShop, useSetMyShop, type MyShop } from '../api/shop-api';
import { ShopBadge } from '../components/ShopBadge';
import { ListingsSection } from '../components/ListingsSection';
import { RequestsSection, usePendingCount } from '../components/RequestsSection';

/** Owner dashboard (design.md 12.11): calm and operational, with restrained clay accents. */
export function OwnerDashboardPage() {
  const myShop = useMyShop();
  if (myShop.isPending) return <PageLoader />;
  if (myShop.isError) return <ErrorState onRetry={() => void myShop.refetch()} />;
  if (!myShop.data) return <Navigate to={paths.openShop} replace />;
  return <Dashboard shop={myShop.data} />;
}

function Dashboard({ shop }: { shop: MyShop }) {
  const toast = useToast();
  const setMyShop = useSetMyShop();
  const [busy, setBusy] = useState(false);
  const pending = usePendingCount();
  const paused = shop.status === 'paused';

  async function toggle() {
    setBusy(true);
    try {
      setMyShop(await setShopStatus(paused ? 'active' : 'paused'));
      toast.show(paused ? 'Your shop is visible again.' : 'Your shop is paused and hidden from renters.');
    } catch (e) {
      toast.show(parseApiError(e).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page pt-5 md:pt-8">
      <section className="relative overflow-hidden rounded-2xl bg-discovery p-5 sm:p-7">
        <div className="pointer-events-none absolute -right-10 -top-16 size-64 rounded-full bg-white/50 blur-3xl" aria-hidden />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
          <ShopBadge name={shop.name} logoUrl={shop.logoUrl} className="size-20 rounded-2xl text-h3 ring-4 ring-white" />
          <div className="min-w-0 flex-1">
            <p className="text-caption font-semibold uppercase tracking-[0.12em] text-primary-dark">Your shop</p>
            <h1 className="truncate text-h2 font-bold tracking-tight">{shop.name}</h1>
            <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-body text-ink-soft">
              <span className={cx('inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-caption font-semibold', paused ? 'bg-warning-tint text-warning-ink' : 'bg-success-tint text-success-ink')}>
                {paused ? <Pause className="size-3.5" aria-hidden /> : <Play className="size-3.5" aria-hidden />}
                {paused ? 'Paused, hidden from renters' : 'Open, visible to renters'}
              </span>
              {shop.location && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="size-3.5" aria-hidden /> {shop.location.area}
                </span>
              )}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <ButtonLink to={paths.editShop} variant="secondary" size="sm" className="rounded-full" icon={<Pencil className="size-4" aria-hidden />}>
              Edit shop
            </ButtonLink>
            <ButtonLink to={paths.shop(shop.id)} variant="secondary" size="sm" className="rounded-full" icon={<Eye className="size-4" aria-hidden />}>
              View public page
            </ButtonLink>
            <Button variant="ghost" size="sm" loading={busy} onClick={() => void toggle()} icon={paused ? <Play className="size-4" aria-hidden /> : <Pause className="size-4" aria-hidden />}>
              {paused ? 'Resume shop' : 'Pause shop'}
            </Button>
          </div>
        </div>
      </section>

      <RequestsSection />

      <ListingsSection
        stats={(active) => (
          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            <Stat icon={<Package className="size-5" aria-hidden />} label="Active listings" value={String(active)} />
            <Stat icon={<Inbox className="size-5" aria-hidden />} label="Pending requests" value={pending} />
            <Stat icon={<CalendarClock className="size-5" aria-hidden />} label="Ongoing rentals" value="—" note="Arrives with rental tracking" />
          </div>
        )}
        empty={
          <div className="mt-6 flex flex-col items-center rounded-2xl border border-dashed border-line bg-surface px-6 py-10 text-center">
            <PipMascot pose="empty" className="w-32" />
            <h2 className="mt-4 text-h4 font-semibold">Your shop is ready. Add your first item to get started.</h2>
            <p className="mt-1 max-w-md text-body text-ink-soft">Listings appear on your public page and in search once you publish them.</p>
          </div>
        }
      />

      <p className="mt-8 text-center text-caption text-ink-soft">
        Need to change your account instead? <Link to={paths.profile} className="font-semibold text-primary-dark hover:underline">Go to your profile</Link>
      </p>
    </div>
  );
}

function Stat({ icon, label, value, note }: { icon: ReactNode; label: string; value: string; note?: string }) {
  return (
    <div className="clay-panel flex items-center gap-4 rounded-xl p-4">
      <span className="grid size-11 place-items-center rounded-lg bg-white text-primary shadow-card">{icon}</span>
      <span>
        <span className="tabular block text-h3 font-bold text-ink">{value}</span>
        <span className="block text-caption font-semibold text-ink-soft">{label}</span>
        {note && <span className="block text-micro text-ink-muted">{note}</span>}
      </span>
    </div>
  );
}
