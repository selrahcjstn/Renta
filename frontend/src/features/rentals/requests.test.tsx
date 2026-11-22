import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { api } from '../../shared/api/client';
import { httpError, mockSessionRestore } from '../../test/auth';
import { renderApp } from '../../test/render-app';
import type { Listing } from '../owner/api/items-api';
import type { RentalRequest } from './api/requests-api';
import { availableActions } from './api/requests-api';

const ITEM_ID = '33333333-3333-4333-8333-333333333333';
const REQUEST_ID = '55555555-5555-4555-8555-555555555555';
const SHOP = { id: '11111111-1111-4111-8111-111111111111', name: 'Lens Lab Rentals', providerType: 'business', logoUrl: null, area: 'Malolos, Bulacan', latitude: 14.84, longitude: 120.81 };

const ITEM: Listing = {
  id: ITEM_ID,
  shopId: SHOP.id,
  category: { id: 'c1', name: 'Cameras', slug: 'cameras', icon: 'camera' },
  name: 'Canon EOS 250D',
  description: 'Light DSLR with two batteries.',
  rentalRate: '500.00',
  rateUnit: 'day',
  depositAmount: '3000.00',
  depositTerms: null,
  conditions: [],
  status: 'active',
  images: [],
  blockedPeriods: [],
  createdAt: '2026-11-22T00:00:00.000Z',
  updatedAt: '2026-11-22T00:00:00.000Z',
  shop: SHOP,
} as Listing;

const request = (over: Partial<RentalRequest> = {}): RentalRequest => ({
  id: REQUEST_ID,
  status: 'PENDING',
  startsAt: '2026-12-24T02:00:00.000Z',
  endsAt: '2026-12-26T02:00:00.000Z',
  message: 'Morning pickup please',
  role: 'renter',
  item: { id: ITEM_ID, name: 'Canon EOS 250D', categorySlug: 'cameras', rentalRate: '500.00', rateUnit: 'day', depositAmount: '3000.00', coverUrl: null },
  shop: { id: SHOP.id, name: SHOP.name, logoUrl: null, area: SHOP.area },
  renter: { id: 'u1', fullName: 'Ana Reyes', avatarUrl: null },
  estimate: { units: 2, total: '1000.00' },
  events: [{ status: 'PENDING', at: '2026-11-22T08:00:00.000Z', by: 'renter' }],
  createdAt: '2026-11-22T08:00:00.000Z',
  updatedAt: '2026-11-22T08:00:00.000Z',
  ...over,
});

let current: RentalRequest;
let getSpy: ReturnType<typeof vi.spyOn>;
let post: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  current = request();
  getSpy = vi.spyOn(api, 'get').mockImplementation((async (url: string, config?: { params?: { scope?: string } }) => {
    if (url === `/items/${ITEM_ID}`) return { data: ITEM };
    if (url === '/shops/mine') throw httpError(404, "You don't have a shop yet.");
    if (url === `/rental-requests/${REQUEST_ID}`) return { data: current };
    if (url === '/rental-requests/mine') return { data: config?.params?.scope === 'closed' ? [] : [current] };
    throw httpError(404, 'Not found');
  }) as never);
  post = vi.spyOn(api, 'post');
  mockSessionRestore(true);
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
});
afterEach(() => vi.restoreAllMocks());

describe('sending a request', () => {
  it('sends the period as exact instants with the trimmed message, then opens the request', async () => {
    post.mockImplementation((async (url: string) => (url === '/rental-requests' ? { data: current } : Promise.reject(new Error(url)))) as never);
    const { router } = renderApp(`/app/items/${ITEM_ID}/request`);
    const pickup = await screen.findByLabelText('Pickup');
    await userEvent.clear(pickup);
    await userEvent.type(pickup, '2026-12-24T10:00');
    const ret = screen.getByLabelText('Return');
    await userEvent.clear(ret);
    await userEvent.type(ret, '2026-12-26T10:00');
    await userEvent.type(screen.getByLabelText(/message to the owner/i), '  Morning pickup please  ');
    expect(screen.getByText('₱1,000.00')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /send request/i }));

    await waitFor(() => expect(router.state.location.pathname).toBe(`/app/rentals/${REQUEST_ID}`));
    expect(post).toHaveBeenCalledWith('/rental-requests', {
      itemId: ITEM_ID,
      startsAt: new Date('2026-12-24T10:00').toISOString(),
      endsAt: new Date('2026-12-26T10:00').toISOString(),
      message: 'Morning pickup please',
    });
    expect(await screen.findByRole('heading', { level: 1, name: 'Your request' })).toBeInTheDocument();
  });

  it("shows the server's reason when the dates are taken", async () => {
    post.mockRejectedValue(httpError(409, 'These dates are already booked. Choose other dates.'));
    renderApp(`/app/items/${ITEM_ID}/request`);
    await userEvent.click(await screen.findByRole('button', { name: /send request/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent('These dates are already booked');
  });
});

describe('following a request', () => {
  it('lists my requests and lets me cancel one after confirming', async () => {
    post.mockImplementation((async (url: string) => {
      if (url !== `/rental-requests/${REQUEST_ID}/cancel`) throw new Error(url);
      current = request({ status: 'CANCELLED', events: [...current.events, { status: 'CANCELLED', at: '2026-11-22T09:00:00.000Z', by: 'renter' }] });
      return { data: current };
    }) as never);
    renderApp('/app/rentals');
    await userEvent.click(await screen.findByRole('link', { name: /canon eos 250d/i }));
    await userEvent.click(await screen.findByRole('button', { name: 'Cancel request' }));
    const dialog = await screen.findByRole('dialog', { name: /cancel this request/i });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Cancel request' }));

    await waitFor(() => expect(post).toHaveBeenCalledWith(`/rental-requests/${REQUEST_ID}/cancel`));
    expect(await screen.findByText(/this request was cancelled/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Cancel request' })).not.toBeInTheDocument();
  });

  it('lets the owner accept, and shows why when the dates were taken meanwhile', async () => {
    current = request({ role: 'owner' });
    post.mockRejectedValueOnce(httpError(409, 'These dates are already booked. Choose other dates.'));
    renderApp(`/app/rentals/${REQUEST_ID}`);
    expect(await screen.findByText('Ana Reyes')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Accept' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('already booked');

    post.mockImplementation((async () => {
      current = request({ role: 'owner', status: 'ACCEPTED', events: [...current.events, { status: 'ACCEPTED', at: '2026-11-22T09:00:00.000Z', by: 'owner' }] });
      return { data: current };
    }) as never);
    await userEvent.click(screen.getByRole('button', { name: 'Accept' }));
    expect(await screen.findByText(/these dates are held for the renter/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cancel request' })).toBeInTheDocument();
  });

  it('shows a not-found page for a request that is not mine', async () => {
    getSpy.mockImplementation((async () => Promise.reject(httpError(404, 'Request not found'))) as never);
    renderApp(`/app/rentals/${REQUEST_ID}`);
    expect(await screen.findByRole('heading', { name: /couldn't find that page/i })).toBeInTheDocument();
  });
});

describe('availableActions', () => {
  it('mirrors the server rules for each side', () => {
    expect(availableActions({ role: 'owner', status: 'PENDING' })).toEqual(['accept', 'reject']);
    expect(availableActions({ role: 'owner', status: 'ACCEPTED' })).toEqual(['cancel']);
    expect(availableActions({ role: 'renter', status: 'ACCEPTED' })).toEqual(['cancel']);
    expect(availableActions({ role: 'renter', status: 'REJECTED' })).toEqual([]);
  });
});
