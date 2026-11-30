import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { api } from '../../shared/api/client';
import { TEST_USER, httpError, mockSessionRestore } from '../../test/auth';
import { renderApp } from '../../test/render-app';
import type { Listing } from './api/items-api';
import type { MyShop } from './api/shop-api';

const SHOP = {
  id: '11111111-1111-4111-8111-111111111111',
  name: 'Ana Camera Rentals',
  providerType: 'individual',
  description: null,
  contactEmail: null,
  contactPhone: null,
  logoUrl: null,
  operatingHours: null,
  status: 'active',
  location: { addressLine: '1 Rizal St.', barangay: null, city: 'Malolos', province: 'Bulacan', latitude: 14.84, longitude: 120.81, area: 'Malolos, Bulacan' },
  createdAt: '2026-11-22T00:00:00.000Z',
  updatedAt: '2026-11-22T00:00:00.000Z',
} satisfies MyShop;

const CATEGORY = { id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', name: 'Cameras', slug: 'cameras', icon: 'camera' };

const listing = (over: Partial<Listing> = {}): Listing => ({
  id: '33333333-3333-4333-8333-333333333333',
  shopId: SHOP.id,
  category: CATEGORY,
  name: 'Canon EOS 250D',
  description: 'Light DSLR with two batteries.',
  rentalRate: '500.00',
  rateUnit: 'day',
  depositAmount: null,
  depositTerms: null,
  conditions: ['Valid ID at pickup'],
  status: 'draft',
  images: [],
  blockedPeriods: [],
  createdAt: '2026-11-22T00:00:00.000Z',
  updatedAt: '2026-11-22T00:00:00.000Z',
  ...over,
});

let items: Listing[];
let post: ReturnType<typeof vi.spyOn>;
let patch: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  items = [];
  vi.spyOn(api, 'get').mockImplementation(async (url: string) => {
    if (url === '/shops/mine') return { data: SHOP };
    if (url === '/categories') return { data: [CATEGORY] };
    if (url === '/shops/mine/items') return { data: items };
    if (url === '/shops/mine/requests') return { data: [] };
    const mine = items.find((i) => url === `/shops/mine/items/${i.id}`);
    if (mine) return { data: mine };
    const pub = items.find((i) => url === `/items/${i.id}`);
    if (pub) return { data: { ...pub, shop: { id: SHOP.id, name: SHOP.name, providerType: 'individual', logoUrl: null, area: 'Malolos, Bulacan', latitude: 14.84, longitude: 120.81 } } };
    if (url === `/shops/${SHOP.id}`) return { data: SHOP };
    if (url === `/shops/${SHOP.id}/items`) return { data: items.filter((i) => i.status === 'active') };
    if (url === '/auth/me') return { data: { ...TEST_USER, role: 'owner' } };
    throw httpError(404, 'Not found');
  });
  post = vi.spyOn(api, 'post');
  patch = vi.spyOn(api, 'patch');
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
  mockSessionRestore(true);
});
afterEach(() => vi.restoreAllMocks());

describe('dashboard listings', () => {
  it('invites an owner with no items to add one', async () => {
    renderApp('/app/owner');
    expect(await screen.findByRole('link', { name: /add your first item/i })).toHaveAttribute('href', '/app/owner/items/new');
  });

  it('lists items with their status, and filters by tab', async () => {
    items = [listing({ id: '1', name: 'Camera', status: 'active' }), listing({ id: '2', name: 'Tripod', status: 'draft' }), listing({ id: '3', name: 'Old lens', status: 'archived' })];
    renderApp('/app/owner');
    const list = await screen.findByRole('heading', { name: 'Your items' });
    expect(list).toBeInTheDocument();
    expect(screen.getByText('Camera')).toBeInTheDocument();
    expect(screen.getByText('Tripod')).toBeInTheDocument();
    expect(screen.queryByText('Old lens')).not.toBeInTheDocument();
    expect(screen.getByText('1', { selector: '.tabular.block' })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('tab', { name: /archived/i }));
    expect(screen.getByText('Old lens')).toBeInTheDocument();
    expect(screen.queryByText('Camera')).not.toBeInTheDocument();
  });
});

describe('listing editor', () => {
  it('checks the fields, then saves a draft and opens it for photos', async () => {
    post.mockImplementation(async (_url: string, body: object) => {
      const created = listing({ ...(body as Partial<Listing>), rentalRate: '499.50', category: CATEGORY });
      items = [created];
      return { data: created };
    });
    const { router } = renderApp('/app/owner/items/new');
    await screen.findByRole('heading', { name: 'Add an item' });
    expect(screen.getByText(/save the item as a draft first/i)).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /save draft/i }));
    expect(screen.getByText('Name the item.')).toBeInTheDocument();
    expect(screen.getByText(/enter a rate above/i)).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText('Item name'), 'Canon EOS 250D');
    await userEvent.selectOptions(screen.getByLabelText('Category'), CATEGORY.id);
    await userEvent.type(screen.getByLabelText('Description'), 'Light DSLR with two batteries.');
    await userEvent.type(screen.getByLabelText('Rental rate'), '499.50');
    await userEvent.type(screen.getByLabelText(/rental conditions/i), 'Valid ID at pickup{enter}');
    await userEvent.click(screen.getByRole('radio', { name: '/ week' }));
    await userEvent.click(screen.getByRole('button', { name: /save draft/i }));

    expect(post).toHaveBeenCalledWith('/shops/mine/items', {
      name: 'Canon EOS 250D',
      description: 'Light DSLR with two batteries.',
      categoryId: CATEGORY.id,
      rentalRate: '499.50',
      rateUnit: 'week',
      depositAmount: null,
      depositTerms: null,
      conditions: ['Valid ID at pickup'],
      status: 'draft',
    });
    await waitFor(() => expect(router.state.location.pathname).toBe(`/app/owner/items/${listing().id}`));
    expect(await screen.findByRole('button', { name: /add photos/i })).toBeInTheDocument();
  });

  it('keeps the rate as text and never accepts letters', async () => {
    renderApp('/app/owner/items/new');
    const rate = await screen.findByLabelText('Rental rate');
    await userEvent.type(rate, 'abc12.5');
    expect(rate).toHaveValue('12.5');
  });

  it('publishes a draft and can archive it', async () => {
    items = [listing()];
    patch.mockImplementation(async (url: string, body: { status?: Listing['status'] }) => {
      items = [listing({ status: body.status ?? 'draft' })];
      return { data: items[0] };
    });
    renderApp(`/app/owner/items/${listing().id}`);
    await userEvent.click(await screen.findByRole('button', { name: /^publish$/i }));
    expect(patch).toHaveBeenCalledWith(`/shops/mine/items/${listing().id}/status`, { status: 'active' });
    expect(await screen.findByText('Published')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^publish$/i })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /^archive$/i }));
    expect(patch).toHaveBeenLastCalledWith(`/shops/mine/items/${listing().id}/status`, { status: 'archived' });
    expect(await screen.findByRole('button', { name: /restore as draft/i })).toBeInTheDocument();
  });

  it('uploads photos and blocks dates on a saved item', async () => {
    items = [listing()];
    post.mockImplementation(async (url: string, body: unknown) => {
      if (url.endsWith('/images')) items = [listing({ images: [{ id: 'img-1', url: '/uploads/items/a.webp', thumbnailUrl: '/uploads/items/a-small.webp' }] })];
      if (url.endsWith('/blocks')) {
        const b = body as { startsAt: string; endsAt: string; reason: string | null };
        items = [listing({ ...items[0], blockedPeriods: [{ id: 'b1', ...b }] })];
      }
      return { data: items[0] };
    });
    const { container } = renderApp(`/app/owner/items/${listing().id}`);
    await screen.findByRole('button', { name: /add photos/i });
    const input = container.querySelector<HTMLInputElement>('input[type="file"][multiple]')!;
    await userEvent.upload(input, new File(['png'], 'cam.png', { type: 'image/png' }));
    expect(post).toHaveBeenCalledWith(`/shops/mine/items/${listing().id}/images`, expect.any(FormData));
    // The owner's photo grid shows the small copy.
    expect((await screen.findByRole('img', { name: /photo 1 of canon/i })).getAttribute('src')).toMatch(/a-small\.webp$/);
    expect(screen.getByText('Cover')).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText('First day'), '2030-12-24');
    await userEvent.type(screen.getByLabelText('Last day'), '2030-12-26');
    await userEvent.type(screen.getByLabelText(/reason/i), 'Holiday');
    await userEvent.click(screen.getByRole('button', { name: /^block$/i }));
    expect(post).toHaveBeenLastCalledWith(`/shops/mine/items/${listing().id}/blocks`, expect.objectContaining({ reason: 'Holiday' }));
    expect(await screen.findByText('Holiday')).toBeInTheDocument();
  });
});

describe('public pages', () => {
  it('shows a published item with its photos, its shop and a way to request it', async () => {
    items = [listing({ status: 'active', images: [{ id: 'i1', url: '/uploads/items/a.webp', thumbnailUrl: '/uploads/items/a-small.webp' }, { id: 'i2', url: '/uploads/items/b.webp', thumbnailUrl: '/uploads/items/b-small.webp' }] })];
    mockSessionRestore(false);
    renderApp(`/app/items/${listing().id}`);
    expect(await screen.findByRole('heading', { level: 1, name: 'Canon EOS 250D' })).toBeInTheDocument();
    // The item page shows the full photo.
    expect(screen.getByRole('img', { name: /photo 1 of 2/i }).getAttribute('src')).toMatch(/\/a\.webp$/);
    await userEvent.click(screen.getByRole('button', { name: 'Next photo' }));
    expect(screen.getByRole('img', { name: /photo 2 of 2/i })).toBeInTheDocument();
    expect(screen.getByText('₱500 / day')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /request to rent/i })).toHaveAttribute('href', `/app/items/${listing().id}/request`);
    expect(screen.getByRole('link', { name: /message owner/i })).toHaveAttribute('href', `/app/messages/new?item=${listing().id}`);
  });

  it("lists a shop's published items on its page", async () => {
    items = [listing({ status: 'active' }), listing({ id: '44444444-4444-4444-8444-444444444444', name: 'Draft tripod' })];
    renderApp(`/app/shops/${SHOP.id}`);
    const panel = await screen.findByRole('tabpanel');
    expect(await within(panel).findByRole('link', { name: 'Canon EOS 250D' })).toBeInTheDocument();
    expect(within(panel).queryByText('Draft tripod')).not.toBeInTheDocument();
  });
});
