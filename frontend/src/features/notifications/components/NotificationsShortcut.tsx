import { Bell, ChevronRight } from 'lucide-react';
import { Link } from 'react-router';
import { paths } from '../../../shared/routing/paths';
import { useUnreadNotifications } from '../api/notifications-api';

/** A row on the profile that opens the notifications, with how many are unread. */
export function NotificationsShortcut() {
  const unread = useUnreadNotifications(true);
  const count = unread.data ?? 0;
  return (
    <Link to={paths.notifications} className="surface-card group flex min-h-16 items-center gap-3 px-4 py-3 transition-shadow hover:shadow-floating">
      <span className="grid size-10 place-items-center rounded-full bg-primary-tint text-primary">
        <Bell className="size-5" aria-hidden />
      </span>
      <span className="flex-1">
        <span className="block font-semibold text-ink">Notifications</span>
        <span className="text-caption text-ink-soft">{count > 0 ? `${count} unread` : 'Requests, agreements, handovers and messages'}</span>
      </span>
      <ChevronRight className="size-5 text-ink-muted transition-transform group-hover:translate-x-0.5" aria-hidden />
    </Link>
  );
}
