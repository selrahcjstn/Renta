import { Link } from 'react-router';
import { formatWhen } from '../../../shared/lib/format';
import { cx } from '../../../shared/lib/cx';
import { paths } from '../../../shared/routing/paths';
import { ButtonLink } from '../../../shared/ui/Button';
import { EmptyState, ErrorState, Skeleton } from '../../../shared/ui/States';
import { useConversations } from '../api/messages-api';
import { Counterpart } from '../components/Counterpart';

/** Messaging inbox (design.md 12.7, PRD MSG-02, MSG-06). */
export function MessagesPage() {
  const conversations = useConversations();

  return (
    <div className="page max-w-3xl pt-5 md:pt-8">
      <h1 className="text-h3 font-bold tracking-tight">Messages</h1>
      {conversations.isError ? (
        <ErrorState className="mt-4" description="We couldn't load your messages." onRetry={() => void conversations.refetch()} />
      ) : !conversations.data ? (
        <div className="mt-4 flex flex-col gap-2">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-20" />
          ))}
        </div>
      ) : conversations.data.length === 0 ? (
        <EmptyState
          title="No messages yet."
          description="Message a shop from any item or shop page to ask about availability."
          action={
            <ButtonLink to={paths.search} variant="secondary">
              Browse items
            </ButtonLink>
          }
        />
      ) : (
        <ul className="surface-card mt-4 divide-y divide-line overflow-hidden">
          {conversations.data.map((c) => {
            const unread = c.unread > 0;
            return (
              <li key={c.id}>
                <Link to={paths.conversation(c.id)} className="flex items-center gap-3 p-4 transition-colors hover:bg-canvas">
                  <Counterpart conversation={c} className="size-12 rounded-full text-body-lg" />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className={cx('truncate', unread ? 'font-bold' : 'font-semibold')}>{c.with.name}</span>
                      {c.lastMessage && (
                        <time dateTime={c.lastMessage.at} className="tabular ml-auto shrink-0 text-caption text-ink-muted">
                          {formatWhen(c.lastMessage.at)}
                        </time>
                      )}
                    </span>
                    {c.item && <span className="block truncate text-caption text-ink-soft">Re: {c.item.name}</span>}
                    <span className="mt-0.5 flex items-center gap-2">
                      <span className={cx('truncate text-body', unread ? 'text-ink' : 'text-ink-soft')}>
                        {c.lastMessage ? `${c.lastMessage.mine ? 'You: ' : ''}${c.lastMessage.body}` : 'No messages yet'}
                      </span>
                      {unread && (
                        <span className="ml-auto grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-primary px-1.5 text-[11px] font-bold text-white">
                          {c.unread > 99 ? '99+' : c.unread}
                          <span className="sr-only"> unread</span>
                        </span>
                      )}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
