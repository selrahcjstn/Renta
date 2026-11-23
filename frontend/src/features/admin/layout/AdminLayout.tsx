import { ArrowLeft, CalendarClock, Flag, LayoutDashboard, Package, ScrollText, Star, Store, Users, type LucideIcon } from 'lucide-react';
import { useEffect } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { BrandLogo } from '../../../shared/brand/BrandLogo';
import { NotFoundPage } from '../../../shared/pages/NotFoundPage';
import { cx } from '../../../shared/lib/cx';
import { paths } from '../../../shared/routing/paths';
import { useAuth } from '../../auth/context/useAuth';

const NAV: { to: string; label: string; icon: LucideIcon }[] = [
  { to: paths.admin, label: 'Overview', icon: LayoutDashboard },
  { to: paths.adminReports, label: 'Reports', icon: Flag },
  { to: paths.adminUsers, label: 'Accounts', icon: Users },
  { to: paths.adminShops, label: 'Shops', icon: Store },
  { to: paths.adminListings, label: 'Listings', icon: Package },
  { to: paths.adminReviews, label: 'Reviews', icon: Star },
  { to: paths.adminRentals, label: 'Rentals', icon: CalendarClock },
  { to: paths.adminAudit, label: 'Audit log', icon: ScrollText },
];

/**
 * The admin dashboard's frame (design.md 12.14): a sidebar on wide screens, a scrolling tab row on
 * phones. Sits inside RequireAuth; anyone signed in who is not an admin gets "not found", so the
 * dashboard does not announce itself.
 */
export function AdminLayout() {
  const auth = useAuth();
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [pathname]);
  if (auth.status !== 'authenticated' || auth.user.role !== 'admin') return <NotFoundPage />;

  return (
    <div className="min-h-dvh bg-canvas md:flex">
      <aside className="border-b border-line bg-surface md:sticky md:top-0 md:flex md:h-dvh md:w-60 md:shrink-0 md:flex-col md:border-b-0 md:border-r">
        <div className="flex items-center justify-between gap-3 px-4 py-3 md:block md:px-5 md:py-5">
          <Link to={paths.admin} aria-label="Admin overview" className="rounded-md">
            <BrandLogo />
          </Link>
          <span className="rounded-full bg-primary-tint px-2.5 py-0.5 text-caption font-semibold text-primary-dark md:mt-2 md:inline-block">Admin</span>
        </div>
        <nav aria-label="Admin" className="flex gap-1 overflow-x-auto px-3 pb-2 md:flex-1 md:flex-col md:overflow-visible md:pb-0">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === paths.admin}
              className={({ isActive }) =>
                cx(
                  'inline-flex min-h-11 shrink-0 items-center gap-2.5 whitespace-nowrap rounded-md px-3 text-label font-semibold transition-colors',
                  isActive ? 'bg-primary-tint text-primary-dark' : 'text-ink-soft hover:bg-canvas hover:text-ink',
                )
              }
            >
              <item.icon className="size-4.5" aria-hidden />
              {item.label}
            </NavLink>
          ))}
        </nav>
        <Link to={paths.home} className="hidden min-h-11 items-center gap-2 px-6 py-4 text-label font-semibold text-ink-soft hover:text-ink md:flex">
          <ArrowLeft className="size-4" aria-hidden />
          Back to Renta
        </Link>
      </aside>
      <main id="main" className="min-w-0 flex-1 px-4 py-6 md:px-8">
        <div className="mx-auto max-w-6xl">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
