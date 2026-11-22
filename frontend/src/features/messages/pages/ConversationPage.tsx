import { ChevronRight, SendHorizontal } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useParams } from 'react-router';
import { parseApiError } from '../../../shared/api/errors';
import { formatDate, formatRate, formatTime } from '../../../shared/lib/format';
import { cx } from '../../../shared/lib/cx';
import { NotFoundPage } from '../../../shared/pages/NotFoundPage';
import { paths } from '../../../shared/routing/paths';
import type { RateUnit } from '../../../shared/types';
import { BackButton } from '../../../shared/ui/BackLink';
import { Button } from '../../../shared/ui/Button';
import { PageLoader } from '../../../shared/ui/PageLoader';
import { ErrorState } from '../../../shared/ui/States';
import { StatusChip } from '../../../shared/ui/StatusChip';
import { getConversation, getItem, getShop } from '../../catalog/catalog';
import { ItemThumb, ShopLogo } from '../../catalog/components/Placeholders';
import { inOrder, useConversation, useMarkRead, useMessages, useSendMessage, type ChatMessage } from '../api/messages-api';
import { Counterpart } from '../components/Counterpart';
import { ReportButton } from '../../reports/ReportButton';

/** Mirrors the API limit. */
const MAX = 2000;

/** One conversation (design.md 12.7). Sample threads keep their demo; anything else is real. */
export function ConversationPage() {
  const { id = '' } = useParams();
  return getConversation(id) ? <SampleConversation id={id} /> : <LiveConversation id={id} />;
}

function LiveConversation({ id }: { id: string }) {
  const conversation = useConversation(id);
  const messages = useMessages(id, conversation.isSuccess);
  const send = useSendMessage(id);
  const markRead = useMarkRead(id);
  const all = inOrder(messages.data);
  const newest = all.at(-1);
  // Reporting covers the latest message the other side sent (PRD MSG-08).
  const latestFromThem = [...all].reverse().find((m) => !m.mine);

  // Reading the thread marks it read, and so does every new message from the other side.
  const readUpTo = useRef<string | null>(null);
  useEffect(() => {
    if (!conversation.isSuccess || !messages.isSuccess) return;
    const key = newest?.id ?? 'empty';
    if (readUpTo.current === key) return;
    readUpTo.current = key;
    if (!newest || !newest.mine) markRead.mutate();
  });

  if (conversation.isPending) return <PageLoader />;
  if (conversation.isError) {
    const status = parseApiError(conversation.error).status;
    return status === 404 || status === 400 ? <NotFoundPage /> : <ErrorState onRetry={() => void conversation.refetch()} />;
  }
  const c = conversation.data;
  const request = c.rentalRequest;

  return (
    <ChatView
      title={c.with.name}
      subtitle={c.role === 'owner' ? 'Renter' : 'Shop'}
      titleLink={c.with.kind === 'shop' ? paths.shop(c.with.id) : undefined}
      avatar={<Counterpart conversation={c} className="size-11 rounded-full text-body" />}
      item={c.item && { id: c.item.id, name: c.item.name, categorySlug: c.item.categorySlug, rate: c.item.rentalRate, rateUnit: c.item.rateUnit, photoUrl: c.item.coverUrl }}
      banner={
        request && (
          <Link to={paths.rental(request.id)} className="mx-4 mt-2 flex items-center gap-2 rounded-md bg-canvas px-3 py-2 text-caption font-semibold text-ink-soft hover:text-ink md:mx-0">
            <StatusChip status={request.status} />
            <span className="flex-1">View the rental request</span>
            <ChevronRight className="size-4" aria-hidden />
          </Link>
        )
      }
      messages={all}
      report={latestFromThem && <ReportButton targetType="message" targetId={latestFromThem.id} label="Report" />}
      loading={messages.isPending}
      error={messages.isError ? "We couldn't load the messages." : null}
      onRetry={() => void messages.refetch()}
      earlier={messages.hasNextPage ? { loading: messages.isFetchingNextPage, load: () => void messages.fetchNextPage() } : null}
      onSend={async (body) => {
        await send.mutateAsync(body);
      }}
    />
  );
}

function SampleConversation({ id }: { id: string }) {
  const conversation = getConversation(id)!;
  const [messages, setMessages] = useState<ChatMessage[]>(() => conversation.messages.map((m) => ({ id: m.id, body: m.body, at: m.at, mine: m.from === 'me' })));
  const shop = getShop(conversation.shopId);
  if (!shop) return <NotFoundPage />;
  const item = conversation.itemId ? getItem(conversation.itemId) : undefined;

  return (
    <ChatView
      title={shop.name}
      subtitle={shop.area}
      titleLink={paths.shop(shop.id)}
      avatar={<ShopLogo shop={shop} className="size-11 rounded-full text-body" />}
      item={item ? { id: item.id, name: item.name, categorySlug: item.categorySlug, rate: item.rate, rateUnit: item.rateUnit, photoUrl: null } : null}
      messages={messages}
      onSend={async (body) => {
        setMessages((all) => [...all, { id: `local-${Date.now()}`, body, at: new Date().toISOString(), mine: true }]);
      }}
    />
  );
}

interface ChatViewProps {
  /** A report link in the header (real threads only). */
  report?: ReactNode;
  title: string;
  subtitle: string;
  titleLink?: string;
  avatar: ReactNode;
  item: { id: string; name: string; categorySlug: string; rate: string; rateUnit: RateUnit; photoUrl: string | null } | null;
  banner?: ReactNode;
  messages: ChatMessage[];
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  earlier?: { loading: boolean; load: () => void } | null;
  onSend: (body: string) => Promise<void>;
}

/** Clear header, linked item, readable bubbles with day breaks, simple composer. */
function ChatView({ report, title, subtitle, titleLink, avatar, item, banner, messages, loading, error, onRetry, earlier, onSend }: ChatViewProps) {
  const [draft, setDraft] = useState('');
  const [sendError, setSendError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const newestId = messages.at(-1)?.id;

  // Follow the newest message, not older pages loaded above.
  useEffect(() => {
    endRef.current?.scrollIntoView?.({ block: 'end' });
  }, [newestId]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const body = draft.trim();
    if (!body || sending) return;
    setSending(true);
    setSendError(null);
    try {
      await onSend(body);
      setDraft('');
    } catch (e) {
      setSendError(parseApiError(e).message);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="mx-auto flex h-[100dvh] max-w-3xl flex-col md:h-[calc(100dvh-4.5rem)] md:py-4">
      <header className="flex items-center gap-3 border-b border-line bg-surface px-4 py-3 md:rounded-t-xl md:border">
        <BackButton fallback={paths.messages} />
        {avatar}
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-semibold">
            {titleLink ? (
              <Link to={titleLink} className="hover:text-primary-dark">
                {title}
              </Link>
            ) : (
              title
            )}
          </h1>
          <p className="truncate text-caption text-ink-soft">{subtitle}</p>
        </div>
        {report}
      </header>

      {item && (
        <Link to={paths.item(item.id)} className="mx-4 mt-3 flex items-center gap-3 rounded-md border border-line bg-surface p-2 pr-3 md:mx-0">
          <ItemThumb categorySlug={item.categorySlug} photoUrl={item.photoUrl} className="size-12 shrink-0 rounded-sm" />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-label font-semibold">{item.name}</span>
            <span className="tabular text-caption text-primary">{formatRate(item.rate, item.rateUnit)}</span>
          </span>
          <ChevronRight className="size-4 text-ink-muted" aria-hidden />
        </Link>
      )}
      {banner}

      <div className="flex-1 overflow-y-auto px-4 py-4 md:px-2" role="log" aria-label={`Conversation with ${title}`}>
        {earlier && (
          <div className="mb-3 flex justify-center">
            <Button variant="ghost" size="sm" loading={earlier.loading} onClick={earlier.load}>
              Show earlier messages
            </Button>
          </div>
        )}
        {loading ? (
          <p className="py-8 text-center text-body text-ink-soft">Loading messages…</p>
        ) : error ? (
          <ErrorState description={error} onRetry={onRetry} />
        ) : messages.length === 0 ? (
          <p className="py-8 text-center text-body text-ink-soft">Say hello and ask anything about availability, pickup or conditions.</p>
        ) : (
          <ol className="flex flex-col gap-2">
            {messages.map((m, i) => {
              const previous = messages[i - 1];
              const newDay = !previous || new Date(previous.at).toDateString() !== new Date(m.at).toDateString();
              const grouped = !newDay && previous?.mine === m.mine;
              return (
                <li key={m.id} className="flex flex-col">
                  {newDay && (
                    <p className="tabular my-3 self-center rounded-full bg-canvas px-3 py-1 text-micro font-semibold text-ink-soft">{formatDate(m.at)}</p>
                  )}
                  <div className={cx('flex flex-col animate-rise', m.mine ? 'items-end' : 'items-start', !grouped && 'mt-2')}>
                    <p
                      className={cx(
                        'max-w-[80%] whitespace-pre-wrap break-words rounded-lg px-4 py-2.5 text-body-lg',
                        m.mine ? 'rounded-br-sm bg-primary text-white' : 'rounded-bl-sm border border-line bg-surface text-ink',
                      )}
                    >
                      <span className="sr-only">{m.mine ? 'You: ' : `${title}: `}</span>
                      {m.body}
                    </p>
                    <time dateTime={m.at} className="tabular mt-1 px-1 text-micro text-ink-muted">
                      {formatTime(m.at)}
                    </time>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
        <div ref={endRef} />
      </div>

      <form onSubmit={(e) => void submit(e)} className="border-t border-line bg-surface p-3 pb-[max(12px,env(safe-area-inset-bottom))] md:rounded-b-xl md:border">
        {sendError && (
          <p role="alert" className="mb-2 text-caption font-medium text-danger-ink">
            {sendError}
          </p>
        )}
        <div className="flex items-end gap-2">
          <label htmlFor="composer" className="sr-only">
            Message {title}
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
            disabled={!draft.trim() || sending}
            aria-label="Send message"
            className="clay-button grid size-12 shrink-0 place-items-center rounded-md disabled:opacity-40"
          >
            <SendHorizontal className="size-5" aria-hidden />
          </button>
        </div>
      </form>
    </div>
  );
}
