import { CalendarClock, Compass, House, MessageCircle, ShieldCheck, Store, UserRound, type LucideIcon } from 'lucide-react';
import { useEffect } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { BrandLogo } from '../../shared/brand/BrandLogo';
import { cx } from '../../shared/lib/cx';
import { LocationPicker } from '../../features/catalog/components/LocationPicker';
import { paths } from '../../shared/routing/paths';
import { ButtonLink } from '../../shared/ui/Button';
import { UserAvatar } from '../../shared/ui/UserAvatar';
import { useAuth } from '../../features/auth/context/useAuth';
import { useUnreadConversations } from '../../features/messages/api/messages-api';
import { NotificationBell } from '../../features/notifications/components/NotificationBell';
import { useMyShop } from '../../features/owner/api/shop-api';

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  badge?: number;
}

/** Mobile primary navigation, in the order design.md 10.9 sets. */
function navItems(unread: number): NavItem[] {
  return [
    { to: paths.home, label: 'Home', icon: House },
    { to: paths.explore, label: 'Explore', icon: Compass },
    { to: paths.messages, label: 'Messages', icon: MessageCircle, badge: unread },
    { to: paths.rentals, label: 'Rentals', icon: CalendarClock },
    { to: paths.profile, label: 'Profile', icon: UserRound },
  ];
}

export function AppLayout() {
  const { pathname } = useLocation();
  const auth = useAuth();
  // Threads with unread messages, only for a signed-in user.
  const unread = useUnreadConversations(auth.status === 'authenticated');
  const items = navItems(auth.status === 'authenticated' ? (unread.data ?? 0) : 0);
  // Owners get their shop and admins the dashboard in the desktop header; on phones both are one
  // tap away from Profile.
  const role = auth.status === 'authenticated' ? auth.user.role : null;
  // Owners always have a shop; an admin only if they opened one.
  const adminShop = useMyShop(role === 'admin');
  const hasShop = role === 'owner' || (role === 'admin' && !!adminShop.data);
  const desktopItems = [
    ...items.filter((item) => item.to !== paths.profile),
    ...(hasShop ? [{ to: paths.owner, label: 'My shop', icon: Store }] : []),
    ...(role === 'admin' ? [{ to: paths.admin, label: 'Admin', icon: ShieldCheck }] : []),
  ];
  // Full-bleed pages (the map, a chat) manage their own height and hide the floating nav's padding.
  const fullBleed = pathname === paths.explore || pathname.startsWith(`${paths.messages}/`);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [pathname]);

  return (
    <div className="min-h-dvh">
      <a href="#main" className="sr-only z-50 rounded-md bg-surface px-4 py-2 focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
        Skip to content
      </a>
      <header className="sticky top-0 z-30 hidden border-b border-line/70 bg-canvas/85 backdrop-blur-md md:block">
        <div className="page flex h-18 items-center gap-6">
          <Link to={paths.home} aria-label="Renta home" className="rounded-md">
            <BrandLogo />
          </Link>
          <LocationPicker className="ml-2" />
          <nav aria-label="Primary" className="ml-auto flex items-center gap-1">
            {desktopItems.map((item: NavItem) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === paths.home}
                className={({ isActive }) =>
                  cx(
                    'relative inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-full px-3 text-label font-semibold transition-colors lg:px-4',
                    isActive ? 'bg-primary-tint text-primary-dark' : 'text-ink-soft hover:text-ink',
                  )
                }
              >
                <item.icon className="size-4.5" aria-hidden />
                {/* Icons only between tablet and laptop widths, so the header never wraps. */}
                <span className="sr-only lg:not-sr-only">{item.label}</span>
                {!!item.badge && <Badge count={item.badge} className="static ml-0.5" />}
              </NavLink>
            ))}
          </nav>
          <NotificationBell />
          <AccountButton />
        </div>
      </header>

      <main id="main" className={cx(!fullBleed && 'pb-32 md:pb-16')}>
        <Outlet />
      </main>

      <nav
        aria-label="Primary"
        className="glass-panel fixed inset-x-3 bottom-3 z-40 mx-auto flex max-w-md items-stretch justify-between rounded-xl px-1.5 py-1.5 md:hidden"
        style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
      >
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === paths.home}
            className={({ isActive }) =>
              cx(
                'relative flex min-h-13 flex-1 flex-col items-center justify-center gap-0.5 rounded-lg text-micro font-semibold transition-colors duration-200',
                isActive ? 'bg-primary-tint text-primary' : 'text-ink-soft',
              )
            }
          >
            {({ isActive }) => (
              <>
                <span className="relative">
                  <item.icon className="size-5.5" strokeWidth={isActive ? 2.3 : 1.9} aria-hidden />
                  {!!item.badge && <Badge count={item.badge} />}
                </span>
                {item.label}
              </>
            )}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}

function Badge({ count, className }: { count: number; className?: string }) {
  return (
    <span
      className={cx(
        'absolute -right-2.5 -top-1.5 grid h-4.5 min-w-4.5 place-items-center rounded-full bg-primary px-1 text-[10px] font-bold leading-none text-white ring-2 ring-white',
        className,
      )}
    >
      {count}
      <span className="sr-only"> unread</span>
    </span>
  );
}

/** Desktop header: the signed-in user's avatar (to the profile), or a sign-in button. */
function AccountButton() {
  const auth = useAuth();
  if (auth.status === 'restoring') return <span className="skeleton size-10 rounded-full" aria-hidden />;
  if (auth.status === 'unauthenticated') {
    return (
      <ButtonLink to={paths.signIn} size="sm" className="rounded-full px-5">
        Sign in
      </ButtonLink>
    );
  }
  return (
    <NavLink
      to={paths.profile}
      aria-label={`Your profile, ${auth.user.fullName}`}
      className={({ isActive }) =>
        cx(
          'flex items-center gap-2 rounded-full py-1 pl-1 pr-3 text-label font-semibold transition-colors',
          isActive ? 'bg-primary-tint text-primary-dark' : 'text-ink hover:bg-white',
        )
      }
    >
      <UserAvatar name={auth.user.fullName} src={auth.user.avatarUrl} className="size-9 text-caption" />
      <span className="max-w-32 truncate">{auth.user.fullName.split(' ')[0]}</span>
    </NavLink>
  );
}
