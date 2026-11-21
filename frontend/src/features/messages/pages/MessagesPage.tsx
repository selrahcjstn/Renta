import { Link } from 'react-router';
import { CONVERSATIONS } from '../../../mocks/sample-data';
import { formatTime } from '../../../shared/lib/format';
import { cx } from '../../../shared/lib/cx';
import { ButtonLink } from '../../../shared/ui/Button';
import { EmptyState } from '../../../shared/ui/States';
import { getItem, getShop } from '../../catalog/catalog';
import { ShopLogo } from '../../catalog/components/Placeholders';
import { paths } from '../../../shared/routing/paths';

/** Messaging inbox (design.md 12.7). */
export function MessagesPage() {
  const conversations = [...CONVERSATIONS].sort((a, b) =>
    (b.messages.at(-1)?.at ?? '').localeCompare(a.messages.at(-1)?.at ?? ''),
  );

  return (
    <div className="page max-w-3xl pt-5 md:pt-8">
      <h1 className="text-h3 font-bold tracking-tight">Messages</h1>
      {conversations.length === 0 ? (
        <EmptyState
          title="No messages yet."
          description="Message a shop from any item or shop page to ask about availability."
          action={<ButtonLink to={paths.search} variant="secondary">Browse items</ButtonLink>}
        />
      ) : (
        <ul className="surface-card mt-4 divide-y divide-line overflow-hidden">
          {conversations.map((c) => {
            const shop = getShop(c.shopId);
            const item = c.itemId ? getItem(c.itemId) : undefined;
            const last = c.messages.at(-1);
            if (!shop) return null;
            return (
              <li key={c.id}>
                <Link to={paths.conversation(c.id)} className="flex items-center gap-3 p-4 transition-colors hover:bg-canvas">
                  <ShopLogo shop={shop} className="size-12 rounded-full text-body-lg" />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className={cx('truncate', c.unread ? 'font-bold' : 'font-semibold')}>{shop.name}</span>
                      {last && <span className="tabular ml-auto shrink-0 text-caption text-ink-muted">{formatTime(last.at)}</span>}
                    </span>
                    {item && <span className="block truncate text-caption text-ink-soft">Re: {item.name}</span>}
                    <span className="mt-0.5 flex items-center gap-2">
                      <span className={cx('truncate text-body', c.unread ? 'text-ink' : 'text-ink-soft')}>
                        {last?.from === 'me' && 'You: '}
                        {last?.body}
                      </span>
                      {c.unread > 0 && (
                        <span className="ml-auto grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-primary px-1.5 text-[11px] font-bold text-white">
                          {c.unread}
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
