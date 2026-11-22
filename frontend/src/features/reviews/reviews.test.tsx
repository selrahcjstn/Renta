import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { api } from '../../shared/api/client';
import { httpError, mockSessionRestore } from '../../test/auth';
import { renderApp } from '../../test/render-app';
import type { RentalRequest } from '../rentals/api/requests-api';
import type { Review } from './api/reviews-api';

const REQUEST_ID = '55555555-5555-4555-8555-555555555555';
const SHOP_ID = '11111111-1111-4111-8111-111111111111';
const ITEM_ID = '33333333-3333-4333-8333-333333333333';

const REQUEST: RentalRequest = {
  id: REQUEST_ID,
  status: 'ACCEPTED',
  rentalStatus: 'COMPLETED',
  startsAt: '2026-12-24T02:00:00.000Z',
  endsAt: '2026-12-26T02:00:00.000Z',
  message: null,
  role: 'renter',
  item: { id: ITEM_ID, name: 'Canon EOS 250D', categorySlug: 'cameras', rentalRate: '500.00', rateUnit: 'day', depositAmount: null, coverUrl: null },
  shop: { id: SHOP_ID, name: 'Lens Lab Rentals', logoUrl: null, area: 'Malolos, Bulacan' },
  renter: { id: 'u1', fullName: 'Ana Reyes', avatarUrl: null },
  estimate: { units: 2, total: '1000.00' },
  events: [{ status: 'PENDING', at: '2026-11-22T08:00:00.000Z', by: 'renter' }],
  createdAt: '2026-11-22T08:00:00.000Z',
  updatedAt: '2026-11-22T08:00:00.000Z',
};

const REVIEW: Review = { id: 'r1', rating: 4, comment: 'Spotless camera.', authorName: 'Ana R.', itemName: 'Canon EOS 250D', createdAt: '2026-11-22T10:00:00.000Z' };

const SHOP = {
  id: SHOP_ID,
  name: 'Lens Lab Rentals',
  providerType: 'business',
  description: null,
  contactEmail: null,
  contactPhone: null,
  logoUrl: null,
  operatingHours: null,
  status: 'active',
  location: { addressLine: '', barangay: null, city: 'Malolos', province: 'Bulacan', latitude: 14.84, longitude: 120.81, area: 'Malolos, Bulacan' },
  rating: { average: '4.5', count: 2 },
  createdAt: '2026-11-01T00:00:00.000Z',
  updatedAt: '2026-11-01T00:00:00.000Z',
};

let review: { canReview: boolean; review: Review | null };
let post: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  review = { canReview: true, review: null };
  vi.spyOn(api, 'get').mockImplementation((async (url: string) => {
    if (url === `/rental-requests/${REQUEST_ID}`) return { data: REQUEST };
    if (url === `/rental-requests/${REQUEST_ID}/review`) return { data: review };
    if (url === `/rental-requests/${REQUEST_ID}/rental`) {
      return { data: { status: 'COMPLETED', role: 'renter', dueAt: null, confirmedAt: null, releasedAt: null, receivedAt: null, returnAckAt: null, returnedAt: null, completedAt: null, actions: [] } };
    }
    if (url === `/rental-requests/${REQUEST_ID}/agreement`) throw httpError(404, 'No agreement');
    if (url === `/shops/${SHOP_ID}`) return { data: SHOP };
    if (url === `/shops/${SHOP_ID}/items`) return { data: [] };
    if (url === `/shops/${SHOP_ID}/reviews`) return { data: { rating: SHOP.rating, reviews: [REVIEW, { ...REVIEW, id: 'r2', rating: 5, comment: null, authorName: 'Ben C.' }], hasMore: false } };
    if (url === '/shops/mine') throw httpError(404, 'No shop');
    throw httpError(404, 'Not found');
  }) as never);
  post = vi.spyOn(api, 'post');
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
});
afterEach(() => vi.restoreAllMocks());

describe('reviews', () => {
  it('asks for a rating, then posts the review and shows it', async () => {
    mockSessionRestore(true);
    post.mockImplementation((async (url: string, body: { rating: number; comment: string | null }) => {
      expect(url).toBe(`/rental-requests/${REQUEST_ID}/review`);
      review = { canReview: false, review: { ...REVIEW, rating: body.rating, comment: body.comment } };
      return { data: review };
    }) as never);
    renderApp(`/app/rentals/${REQUEST_ID}`);
    const form = await screen.findByRole('region', { name: /how was renting from lens lab rentals/i });
    await userEvent.click(within(form).getByRole('button', { name: 'Post review' }));
    expect(within(form).getByText(/choose from 1 to 5 stars/i)).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();

    await userEvent.click(within(form).getByRole('radio', { name: /4 stars/i }));
    await userEvent.type(within(form).getByLabelText(/your review/i), '  Spotless camera.  ');
    await userEvent.click(within(form).getByRole('button', { name: 'Post review' }));
    expect(post).toHaveBeenCalledWith(`/rental-requests/${REQUEST_ID}/review`, { rating: 4, comment: 'Spotless camera.' });
    const done = await screen.findByRole('region', { name: 'Your review' });
    expect(within(done).getByRole('img', { name: '4 out of 5 stars' })).toBeInTheDocument();
  });

  it("lists a shop's reviews with its average", async () => {
    mockSessionRestore(false);
    renderApp(`/app/shops/${SHOP_ID}`);
    expect(await screen.findByText('(2 reviews)', { exact: false })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('tab', { name: /reviews/i }));
    expect(await screen.findByText('Spotless camera.')).toBeInTheDocument();
    expect(screen.getByText('from 2 reviews')).toBeInTheDocument();
    expect(screen.getByText(/ben c\. · rented canon eos 250d/i)).toBeInTheDocument();
  });
});

describe('reports', () => {
  it('sends a report with a reason and details', async () => {
    mockSessionRestore(true);
    post.mockResolvedValue({ data: { id: 'rep1', status: 'open' } });
    renderApp(`/app/rentals/${REQUEST_ID}`);
    await userEvent.click(await screen.findByRole('button', { name: 'Report a problem' }));
    const dialog = await screen.findByRole('dialog', { name: 'Report a problem' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Send report' }));
    expect(within(dialog).getByRole('alert')).toHaveTextContent(/choose a reason/i);

    await userEvent.click(within(dialog).getByRole('radio', { name: /problem with the item or rental/i }));
    await userEvent.type(within(dialog).getByLabelText(/details/i), 'The strap was torn.');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Send report' }));
    expect(post).toHaveBeenCalledWith('/reports', { targetType: 'rental', targetId: REQUEST_ID, reason: 'item_problem', details: 'The strap was torn.' });
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Report a problem' })).not.toBeInTheDocument());
  });

  it('asks a signed-out visitor to sign in first', async () => {
    mockSessionRestore(false);
    const { router } = renderApp(`/app/shops/${SHOP_ID}`);
    await userEvent.click(await screen.findByRole('tab', { name: /about/i }));
    await userEvent.click(screen.getByRole('button', { name: 'Report this shop' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/signin'));
  });
});
