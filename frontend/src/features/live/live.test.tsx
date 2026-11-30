import { screen, waitFor } from '@testing-library/react';
import { api } from '../../shared/api/client';
import { mockSessionRestore } from '../../test/auth';
import { renderApp } from '../../test/render-app';

/** A fetch answer whose body is a server-sent event stream we write to. */
function liveStream() {
  let push!: (text: string) => void;
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      push = (text) => controller.enqueue(new TextEncoder().encode(text));
    },
  });
  const fetchMock = vi.fn(async () => new Response(body, { status: 200, headers: { 'Content-Type': 'text/event-stream' } }));
  vi.stubGlobal('fetch', fetchMock);
  return { fetchMock, send: (type: string, data: unknown = {}) => push(`event: ${type}\ndata: ${JSON.stringify(data)}\n\n`) };
}

let get: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  get = vi.spyOn(api, 'get').mockImplementation(async (url: string) => {
    if (url === '/notifications') return { data: { notifications: [], hasMore: false, unread: 0 } };
    if (url.endsWith('/unread')) return { data: { count: 0, conversations: 0 } };
    return { data: [] };
  });
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
  mockSessionRestore(true);
});
afterEach(() => vi.restoreAllMocks());

const calls = (url: string) => (get.mock.calls as unknown[][]).filter((call) => call[0] === url).length;

describe('live updates', () => {
  it('opens the stream with the access token in a header, never in the address', async () => {
    const { fetchMock } = liveStream();
    renderApp('/app/notifications');
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toMatch(/\/events$/);
    expect(init.headers).toMatchObject({ Authorization: 'Bearer test-access-token' });
  });

  it('reloads notifications the moment the server says they changed', async () => {
    const { send } = liveStream();
    renderApp('/app/notifications');
    await screen.findByRole('heading', { level: 1, name: /notifications/i });
    send('ready');
    await waitFor(() => expect(calls('/notifications')).toBeGreaterThanOrEqual(2));
    const before = calls('/notifications');
    send('notification');
    await waitFor(() => expect(calls('/notifications')).toBe(before + 1));
  });

  it('reloads the inbox when a message arrives', async () => {
    const { send } = liveStream();
    renderApp('/app/messages');
    await waitFor(() => expect(calls('/conversations')).toBeGreaterThanOrEqual(1));
    const before = calls('/conversations');
    send('message', { conversationId: 'c-1' });
    await waitFor(() => expect(calls('/conversations')).toBe(before + 1));
  });
});
