import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { api } from '../../shared/api/client';
import { httpError, mockSessionRestore } from '../../test/auth';
import { renderApp } from '../../test/render-app';
import type { AppNotification } from './api/notifications-api';

const REQUEST = '55555555-5555-4555-8555-555555555555';

const note = (over: Partial<AppNotification>): AppNotification => ({
  id: 'n1',
  type: 'request.created',
  title: 'New request for Canon EOS 250D',
  body: 'Ana Reyes wants to rent it.',
  link: `/app/rentals/${REQUEST}`,
  readAt: null,
  createdAt: new Date().toISOString(),
  ...over,
});

let notes: AppNotification[];
let post: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  notes = [
    note({}),
    note({ id: 'n2', type: 'message.received', title: 'New message from Lens Lab', body: 'See you at 10!', link: '/app/messages/abc', readAt: '2026-11-21T08:00:00.000Z', createdAt: '2026-11-21T07:00:00.000Z' }),
  ];
  vi.spyOn(api, 'get').mockImplementation((async (url: string) => {
    if (url === '/notifications') return { data: { notifications: notes, hasMore: false, unread: notes.filter((n) => !n.readAt).length } };
    if (url === '/notifications/unread') return { data: { count: notes.filter((n) => !n.readAt).length } };
    throw httpError(404, 'Not found');
  }) as never);
  post = vi.spyOn(api, 'post').mockImplementation((async (url: string) => {
    if (url === '/notifications/read-all') notes = notes.map((n) => ({ ...n, readAt: n.readAt ?? new Date().toISOString() }));
    const one = /^\/notifications\/(.+)\/read$/.exec(url);
    if (one) notes = notes.map((n) => (n.id === one[1] ? { ...n, readAt: new Date().toISOString() } : n));
    return { data: undefined };
  }) as never);
  mockSessionRestore(true);
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
});
afterEach(() => vi.restoreAllMocks());

describe('notifications', () => {
  it('lists newest first, marks unread ones, and shows the count on the bell', async () => {
    renderApp('/app/notifications');
    const first = await screen.findByRole('button', { name: /unread:\s*new request for canon eos 250d/i });
    expect(within(first).getByText('Ana Reyes wants to rent it.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^new message from lens lab/i })).toBeInTheDocument();
    expect((await screen.findAllByRole('link', { name: 'Notifications, 1 unread' })).length).toBeGreaterThan(0);
  });

  it('opens the linked page and marks the notification read', async () => {
    const { router } = renderApp('/app/notifications');
    await userEvent.click(await screen.findByRole('button', { name: /new request for canon eos 250d/i }));
    expect(post).toHaveBeenCalledWith('/notifications/n1/read');
    await waitFor(() => expect(router.state.location.pathname).toBe(`/app/rentals/${REQUEST}`));
  });

  it('marks everything read at once', async () => {
    renderApp('/app/notifications');
    await userEvent.click(await screen.findByRole('button', { name: /mark all as read/i }));
    expect(post).toHaveBeenCalledWith('/notifications/read-all');
    await waitFor(() => expect(screen.queryByRole('button', { name: /mark all as read/i })).not.toBeInTheDocument());
    expect(screen.queryByText('Unread:', { exact: false })).not.toBeInTheDocument();
  });

  it('says when there is nothing yet', async () => {
    notes = [];
    renderApp('/app/notifications');
    expect(await screen.findByRole('heading', { name: /no notifications yet/i })).toBeInTheDocument();
  });
});
