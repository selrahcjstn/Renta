import { AlarmClock, Bell, CalendarCheck, CheckCheck, FileSignature, MessageCircle, PackageCheck, XCircle, type LucideIcon } from 'lucide-react';
import { useNavigate } from 'react-router';
import { formatWhen } from '../../../shared/lib/format';
import { cx } from '../../../shared/lib/cx';
import { Button } from '../../../shared/ui/Button';
import { EmptyState, ErrorState, Skeleton } from '../../../shared/ui/States';
import { useMarkAllNotificationsRead, useMarkNotificationRead, useNotifications, type AppNotification } from '../api/notifications-api';

/** An icon per kind, always next to the text (design.md 10.10). */
function iconFor(type: string): LucideIcon {
  if (type.startsWith('message.')) return MessageCircle;
  if (type.startsWith('agreement.')) return FileSignature;
  if (type === 'request.rejected' || type === 'request.cancelled') return XCircle;
  if (type === 'rental.due_soon' || type === 'rental.overdue') return AlarmClock;
  if (type.startsWith('rental.')) return PackageCheck;
  if (type.startsWith('request.')) return CalendarCheck;
  return Bell;
}

/** In-app notifications (PRD 5.10), newest first. Opening one marks it read. */
export function NotificationsPage() {
  const navigate = useNavigate();
  const query = useNotifications();
  const markRead = useMarkNotificationRead();
  const markAll = useMarkAllNotificationsRead();
  const items = query.data?.pages.flatMap((page) => page.notifications);
  const unread = query.data?.pages[0]?.unread ?? 0;

  const open = (n: AppNotification) => {
    if (!n.readAt) markRead.mutate(n.id);
    if (n.link) void navigate(n.link);
  };

  return (
    <div className="page max-w-3xl pt-5 md:pt-8">
      <div className="flex items-center gap-3">
        <h1 className="flex-1 text-h3 font-bold tracking-tight">Notifications</h1>
        {unread > 0 && (
          <Button variant="ghost" size="sm" loading={markAll.isPending} icon={<CheckCheck className="size-4" aria-hidden />} onClick={() => markAll.mutate()}>
            Mark all as read
          </Button>
        )}
      </div>

      {query.isError ? (
        <ErrorState className="mt-4" description="We couldn't load your notifications." onRetry={() => void query.refetch()} />
      ) : !items ? (
        <div className="mt-4 flex flex-col gap-2">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-20" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState pose="sleepy" title="No notifications yet." description="Requests, agreements, handovers and messages show up here." />
      ) : (
        <>
          <ul className="surface-card mt-4 divide-y divide-line overflow-hidden">
            {items.map((n) => {
              const Icon = iconFor(n.type);
              const isUnread = !n.readAt;
              return (
                <li key={n.id}>
                  <button type="button" onClick={() => open(n)} className={cx('flex w-full items-start gap-3 p-4 text-left transition-colors hover:bg-canvas', isUnread && 'bg-primary-tint/40')}>
                    <span className={cx('grid size-10 shrink-0 place-items-center rounded-full', isUnread ? 'bg-primary text-white' : 'bg-canvas text-ink-soft')}>
                      <Icon className="size-5" aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-start gap-2">
                        <span className={cx('flex-1 text-body', isUnread ? 'font-bold text-ink' : 'font-semibold text-ink-soft')}>
                          {isUnread && <span className="sr-only">Unread: </span>}
                          {n.title}
                        </span>
                        <time dateTime={n.createdAt} className="tabular shrink-0 text-caption text-ink-muted">
                          {formatWhen(n.createdAt)}
                        </time>
                      </span>
                      {n.body && <span className="mt-0.5 block text-body text-ink-soft">{n.body}</span>}
                    </span>
                    {isUnread && <span className="mt-2 size-2.5 shrink-0 rounded-full bg-primary" aria-hidden />}
                  </button>
                </li>
              );
            })}
          </ul>
          {query.hasNextPage && (
            <div className="mt-4 flex justify-center">
              <Button variant="secondary" loading={query.isFetchingNextPage} onClick={() => void query.fetchNextPage()}>
                Show older
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
