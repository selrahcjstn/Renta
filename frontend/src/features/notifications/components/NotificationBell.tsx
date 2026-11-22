import { Bell } from 'lucide-react';
import { NavLink } from 'react-router';
import { cx } from '../../../shared/lib/cx';
import { paths } from '../../../shared/routing/paths';
import { useAuth } from '../../auth/context/useAuth';
import { useUnreadNotifications } from '../api/notifications-api';

/** The bell to the notifications page, with the unread count. Only for a signed-in user. */
export function NotificationBell({ className }: { className?: string }) {
  const auth = useAuth();
  const signedIn = auth.status === 'authenticated';
  const unread = useUnreadNotifications(signedIn);
  if (!signedIn) return null;
  const count = unread.data ?? 0;

  return (
    <NavLink
      to={paths.notifications}
      aria-label={count > 0 ? `Notifications, ${count} unread` : 'Notifications'}
      className={({ isActive }) =>
        cx(
          'relative grid size-11 shrink-0 place-items-center rounded-full transition-colors',
          isActive ? 'bg-primary-tint text-primary-dark' : 'text-ink-soft hover:bg-white hover:text-ink',
          className,
        )
      }
    >
      <Bell className="size-5" aria-hidden />
      {count > 0 && (
        <span aria-hidden className="absolute right-1 top-1 grid h-4.5 min-w-4.5 place-items-center rounded-full bg-primary px-1 text-[10px] font-bold leading-none text-white ring-2 ring-white">
          {count > 99 ? '99+' : count}
        </span>
      )}
    </NavLink>
  );
}
