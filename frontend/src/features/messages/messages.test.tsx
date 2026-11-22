import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { api } from '../../shared/api/client';
import { formatWhen } from '../../shared/lib/format';
import { httpError, mockSessionRestore } from '../../test/auth';
import { renderApp } from '../../test/render-app';
import type { ChatMessage, Conversation } from './api/messages-api';

const ID = '66666666-6666-4666-8666-666666666666';
const ITEM_ID = '33333333-3333-4333-8333-333333333333';

const CONVERSATION: Conversation = {
  id: ID,
  role: 'renter',
  with: { kind: 'shop', id: '11111111-1111-4111-8111-111111111111', name: 'Lens Lab Rentals', imageUrl: null },
  item: { id: ITEM_ID, name: 'Canon EOS 250D', categorySlug: 'cameras', rentalRate: '500.00', rateUnit: 'day', coverUrl: null },
  rentalRequest: { id: '55555555-5555-4555-8555-555555555555', status: 'PENDING' },
  lastMessage: { body: 'Yes, it is free on Saturday.', at: '2026-11-22T06:00:00.000Z', mine: false },
  unread: 2,
  updatedAt: '2026-11-22T06:00:00.000Z',
};

const message = (n: number, mine = n % 2 === 0): ChatMessage => ({
  id: `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`,
  body: `Message ${n}`,
  at: `2026-11-22T0${Math.min(n, 9)}:00:00.000Z`,
  mine,
});

let getSpy: ReturnType<typeof vi.spyOn>;
let post: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  getSpy = vi.spyOn(api, 'get').mockImplementation((async (url: string, config?: { params?: { before?: string } }) => {
    if (url === '/conversations') return { data: [CONVERSATION] };
    if (url === '/conversations/unread') return { data: { conversations: 1 } };
    if (url === `/conversations/${ID}`) return { data: CONVERSATION };
    if (url === `/conversations/${ID}/messages`) {
      return config?.params?.before ? { data: { messages: [message(1)], hasMore: false } } : { data: { messages: [message(2), message(3)], hasMore: true } };
    }
    throw httpError(404, 'Not found');
  }) as never);
  post = vi.spyOn(api, 'post').mockImplementation((async (url: string, body?: { body?: string }) => {
    if (url === `/conversations/${ID}/read`) return { data: undefined };
    if (url === `/conversations/${ID}/messages`) return { data: { id: 'new-1', body: body!.body, at: new Date().toISOString(), mine: true } };
    if (url === '/conversations') return { data: CONVERSATION };
    throw new Error(url);
  }) as never);
  mockSessionRestore(true);
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
});
afterEach(() => vi.restoreAllMocks());

describe('inbox', () => {
  it('lists threads with the item, the last message and an unread count, and badges the navigation', async () => {
    renderApp('/app/messages');
    const link = await screen.findByRole('link', { name: /lens lab rentals/i });
    expect(within(link).getByText('Re: Canon EOS 250D')).toBeInTheDocument();
    expect(within(link).getByText('Yes, it is free on Saturday.')).toBeInTheDocument();
    expect(within(link).getByText(formatWhen(CONVERSATION.lastMessage!.at))).toBeInTheDocument();
    expect(within(link).getByText('2')).toBeInTheDocument();
    await waitFor(() => expect(getSpy).toHaveBeenCalledWith('/conversations/unread'));
    expect((await screen.findAllByRole('link', { name: /messages\s*1\s*unread/i })).length).toBeGreaterThan(0);
  });
});

describe('a conversation', () => {
  it('shows the history, marks it read, loads earlier messages and sends new ones', async () => {
    renderApp(`/app/messages/${ID}`);
    const log = await screen.findByRole('log', { name: /conversation with lens lab rentals/i });
    expect(await within(log).findByText('Message 3')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /view the rental request/i })).toBeInTheDocument();
    await waitFor(() => expect(post).toHaveBeenCalledWith(`/conversations/${ID}/read`));

    await userEvent.click(within(log).getByRole('button', { name: /show earlier messages/i }));
    expect(await within(log).findByText('Message 1')).toBeInTheDocument();
    expect(getSpy).toHaveBeenCalledWith(`/conversations/${ID}/messages`, { params: { limit: 30, before: message(2).id } });

    const box = screen.getByLabelText(/message lens lab rentals/i);
    await userEvent.type(box, '  See you at 10!  {enter}');
    expect(post).toHaveBeenCalledWith(`/conversations/${ID}/messages`, { body: 'See you at 10!' });
    expect(await within(log).findByText('See you at 10!')).toBeInTheDocument();
    expect(box).toHaveValue('');
  });

  it('keeps the draft and explains when sending fails', async () => {
    post.mockImplementation((async (url: string) => {
      if (url.endsWith('/messages')) throw httpError(429, 'Too many');
      return { data: undefined };
    }) as never);
    renderApp(`/app/messages/${ID}`);
    const box = await screen.findByLabelText(/message lens lab rentals/i);
    await userEvent.type(box, 'Hello{enter}');
    expect(await screen.findByRole('alert')).toHaveTextContent(/too many attempts/i);
    expect(box).toHaveValue('Hello');
  });

  it("shows a not-found page for a thread that isn't mine", async () => {
    getSpy.mockImplementation((async () => Promise.reject(httpError(404, 'Conversation not found'))) as never);
    renderApp(`/app/messages/${ID}`);
    expect(await screen.findByRole('heading', { name: /couldn't find that page/i })).toBeInTheDocument();
  });
});

describe('starting a conversation', () => {
  it('opens the thread for an item and replaces the address with it', async () => {
    const { router } = renderApp(`/app/messages/new?item=${ITEM_ID}`);
    await waitFor(() => expect(router.state.location.pathname).toBe(`/app/messages/${ID}`));
    expect(post).toHaveBeenCalledWith('/conversations', { itemId: ITEM_ID });
  });

  it("says why when it can't be opened", async () => {
    post.mockRejectedValue(httpError(403, "You can't message your own shop."));
    renderApp('/app/messages/new?shop=11111111-1111-4111-8111-111111111111');
    expect(await screen.findByRole('heading', { name: "You can't message your own shop." })).toBeInTheDocument();
  });

  it('goes to the inbox for a link without a valid target', async () => {
    const { router } = renderApp('/app/messages/new?item=nope');
    await waitFor(() => expect(router.state.location.pathname).toBe('/app/messages'));
  });
});
