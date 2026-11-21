import { ChevronRight, SendHorizontal } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router';
import { formatRate, formatTime } from '../../../shared/lib/format';
import { cx } from '../../../shared/lib/cx';
import { NotFoundPage } from '../../../shared/pages/NotFoundPage';
import type { Message } from '../../../shared/types';
import { BackButton } from '../../../shared/ui/BackLink';
import { getConversation, getItem, getShop } from '../../catalog/catalog';
import { ItemThumb, ShopLogo } from '../../catalog/components/Placeholders';
import { paths } from '../../../shared/routing/paths';

const MAX = 1000;

/** One conversation: clear header, linked item, readable bubbles, simple composer (design.md 12.7). */
export function ConversationPage() {
  const { id = '' } = useParams();
  const conversation = getConversation(id);
  const [messages, setMessages] = useState<Message[]>(conversation?.messages ?? []);
  const [draft, setDraft] = useState('');
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView?.({ block: 'end' });
  }, [messages.length]);

  const shop = conversation && getShop(conversation.shopId);
  if (!conversation || !shop) return <NotFoundPage />;
  const item = conversation.itemId ? getItem(conversation.itemId) : undefined;

  function send(event: FormEvent) {
    event.preventDefault();
    const body = draft.trim();
    if (!body) return;
    setMessages((all) => [...all, { id: `local-${Date.now()}`, from: 'me', body, at: new Date().toISOString() }]);
    setDraft('');
  }

  return (
    <div className="mx-auto flex h-[100dvh] max-w-3xl flex-col md:h-[calc(100dvh-4.5rem)] md:py-4">
      <header className="flex items-center gap-3 border-b border-line bg-surface px-4 py-3 md:rounded-t-xl md:border">
        <BackButton fallback={paths.messages} />
        <ShopLogo shop={shop} className="size-11 rounded-full text-body" />
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-semibold">{shop.name}</h1>
          <p className="truncate text-caption text-ink-soft">{shop.area}</p>
        </div>
      </header>

      {item && (
        <Link to={paths.item(item.id)} className="mx-4 mt-3 flex items-center gap-3 rounded-md border border-line bg-surface p-2 pr-3 md:mx-0">
          <ItemThumb categorySlug={item.categorySlug} className="size-12 shrink-0 rounded-sm" />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-label font-semibold">{item.name}</span>
            <span className="tabular text-caption text-primary">{formatRate(item.rate, item.rateUnit)}</span>
          </span>
          <ChevronRight className="size-4 text-ink-muted" aria-hidden />
        </Link>
      )}

      <div className="flex-1 overflow-y-auto px-4 py-4 md:px-2" role="log" aria-label={`Conversation with ${shop.name}`}>
        <ol className="flex flex-col gap-2">
          {messages.map((m, i) => {
            const mine = m.from === 'me';
            const grouped = messages[i - 1]?.from === m.from;
            return (
              <li key={m.id} className={cx('flex flex-col animate-rise', mine ? 'items-end' : 'items-start', !grouped && 'mt-2')}>
                <p
                  className={cx(
                    'max-w-[80%] whitespace-pre-wrap break-words rounded-lg px-4 py-2.5 text-body-lg',
                    mine ? 'rounded-br-sm bg-primary text-white' : 'rounded-bl-sm border border-line bg-surface text-ink',
                  )}
                >
                  <span className="sr-only">{mine ? 'You: ' : `${shop.name}: `}</span>
                  {m.body}
                </p>
                <time dateTime={m.at} className="tabular mt-1 px-1 text-micro text-ink-muted">
                  {formatTime(m.at)}
                </time>
              </li>
            );
          })}
        </ol>
        <div ref={endRef} />
      </div>

      <form onSubmit={send} className="flex items-end gap-2 border-t border-line bg-surface p-3 pb-[max(12px,env(safe-area-inset-bottom))] md:rounded-b-xl md:border">
        <label htmlFor="composer" className="sr-only">
          Message {shop.name}
        </label>
        <textarea
          id="composer"
          rows={1}
          value={draft}
          maxLength={MAX}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              e.currentTarget.form?.requestSubmit();
            }
          }}
          placeholder="Type a message"
          className="max-h-32 min-h-12 flex-1 resize-none rounded-md border border-line bg-canvas px-4 py-3 text-body-lg outline-none focus:border-primary focus:bg-surface"
        />
        <button
          type="submit"
          disabled={!draft.trim()}
          aria-label="Send message"
          className="clay-button grid size-12 shrink-0 place-items-center rounded-md disabled:opacity-40"
        >
          <SendHorizontal className="size-5" aria-hidden />
        </button>
      </form>
    </div>
  );
}
