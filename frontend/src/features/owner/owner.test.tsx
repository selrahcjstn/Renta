import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { api } from '../../shared/api/client';
import { TEST_USER, httpError, mockSessionRestore } from '../../test/auth';
import { renderApp } from '../../test/render-app';
import type { MyShop } from './api/shop-api';

const SHOP: MyShop = {
  id: '11111111-1111-4111-8111-111111111111',
  name: 'Ana Camera Rentals',
  providerType: 'individual',
  description: 'Cameras for events.',
  contactEmail: 'ana@example.com',
  contactPhone: null,
  logoUrl: null,
  operatingHours: 'Mon–Sat, 9–7',
  status: 'active',
  location: { addressLine: '123 Rizal St.', barangay: 'San Vicente', city: 'Malolos', province: 'Bulacan', latitude: 14.8433, longitude: 120.8114, area: 'San Vicente, Malolos, Bulacan' },
  createdAt: '2026-11-22T00:00:00.000Z',
  updatedAt: '2026-11-22T00:00:00.000Z',
};

let myShop: MyShop | null;
let post: ReturnType<typeof vi.spyOn>;
let patch: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  myShop = null;
  vi.spyOn(api, 'get').mockImplementation(async (url: string) => {
    if (url === '/shops/mine') {
      if (!myShop) throw httpError(404, "You don't have a shop yet.");
      return { data: myShop };
    }
    if (url === '/shops/mine/requests') return { data: [] };
    if (url === `/shops/${SHOP.id}`) return { data: { ...SHOP, location: { ...SHOP.location!, addressLine: '' } } };
    if (url === '/auth/me') return { data: { ...TEST_USER, role: 'owner' } };
    if (url.startsWith('/shops/')) throw httpError(404, 'This shop is not available.');
    return { data: [] };
  });
  post = vi.spyOn(api, 'post');
  patch = vi.spyOn(api, 'patch');
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
  mockSessionRestore(true);
});
afterEach(() => vi.restoreAllMocks());

const next = () => userEvent.click(screen.getByRole('button', { name: /continue/i }));

describe('open your shop', () => {
  it('sends a renter without a shop from the dashboard to the setup', async () => {
    const { router } = renderApp('/app/owner');
    await waitFor(() => expect(router.state.location.pathname).toBe('/app/owner/setup'));
    expect(await screen.findByRole('heading', { level: 1, name: 'About your shop' })).toBeInTheDocument();
  });

  it('checks each step, reviews, then opens the shop and lands on the dashboard', async () => {
    post.mockImplementation(async () => {
      myShop = SHOP;
      return { data: SHOP };
    });
    const { router } = renderApp('/app/owner/setup');
    await screen.findByRole('heading', { name: 'About your shop' });

    await next();
    expect(screen.getByText('Give your shop a name.')).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Shop name'), 'Ana Camera Rentals');
    await userEvent.click(screen.getByRole('radio', { name: /rental business/i }));
    await next();

    expect(await screen.findByRole('heading', { name: 'Contact and hours' })).toBeInTheDocument();
    expect(screen.getByLabelText(/contact email/i)).toHaveValue('ana@example.com');
    await userEvent.type(screen.getByLabelText(/opening hours/i), 'Mon–Sat, 9–7');
    await next();

    expect(await screen.findByRole('heading', { name: 'Location' })).toBeInTheDocument();
    await next();
    expect(screen.getByText('Enter the street or building.')).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Street or building'), '123 Rizal St.');
    await userEvent.type(screen.getByLabelText('City or municipality'), 'Malolos');
    await next();

    expect(await screen.findByRole('heading', { name: 'Review' })).toBeInTheDocument();
    expect(screen.getByText(/Ana Camera Rentals · Rental business/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /open my shop/i }));

    expect(post).toHaveBeenCalledWith('/shops', expect.objectContaining({
      name: 'Ana Camera Rentals',
      providerType: 'business',
      operatingHours: 'Mon–Sat, 9–7',
      contactPhone: null,
      location: expect.objectContaining({ addressLine: '123 Rizal St.', city: 'Malolos', latitude: 14.8433, longitude: 120.8114 }),
    }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/app/owner'));
    expect(await screen.findByRole('heading', { level: 1, name: 'Ana Camera Rentals' })).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: /my shop/i })).toBeInTheDocument();
  });

  it('shows the server message if the shop cannot be opened', async () => {
    post.mockRejectedValue(httpError(409, 'You already have a shop. You can edit it from your dashboard.'));
    renderApp('/app/owner/setup');
    await screen.findByRole('heading', { name: 'About your shop' });
    await userEvent.type(screen.getByLabelText('Shop name'), 'Ana');
    await next();
    await next();
    await userEvent.type(await screen.findByLabelText('Street or building'), '123 Rizal St.');
    await userEvent.type(screen.getByLabelText('City or municipality'), 'Malolos');
    await next();
    await userEvent.click(await screen.findByRole('button', { name: /open my shop/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/already have a shop/);
  });
});

describe('dashboard', () => {
  beforeEach(() => {
    myShop = SHOP;
  });

  it('pauses and resumes the shop', async () => {
    patch.mockImplementation(async (_url: string, body: { status: 'active' | 'paused' }) => ({ data: { ...SHOP, status: body.status } }));
    renderApp('/app/owner');
    expect(await screen.findByText('Open, visible to renters')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /pause shop/i }));
    expect(patch).toHaveBeenCalledWith('/shops/mine/status', { status: 'paused' });
    expect(await screen.findByText('Paused, hidden from renters')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /resume shop/i }));
    expect(patch).toHaveBeenLastCalledWith('/shops/mine/status', { status: 'active' });
  });

  it('edits the shop and saves only when something changed', async () => {
    patch.mockImplementation(async (_url: string, body: { name: string }) => ({ data: { ...SHOP, name: body.name } }));
    renderApp('/app/owner/shop');
    const save = await screen.findByRole('button', { name: /save changes/i });
    expect(save).toBeDisabled();
    const name = screen.getByLabelText('Shop name');
    await userEvent.clear(name);
    await userEvent.type(name, 'Ana Rentals');
    expect(save).toBeEnabled();
    await userEvent.click(save);
    expect(patch).toHaveBeenCalledWith('/shops/mine', expect.objectContaining({ name: 'Ana Rentals', providerType: 'individual' }));
    expect(await screen.findByText('Shop details saved.')).toBeInTheDocument();
    expect(screen.getByText('All changes saved.')).toBeInTheDocument();
  });
});

describe('public shop page', () => {
  it('loads a real shop from the API', async () => {
    renderApp(`/app/shops/${SHOP.id}`);
    expect(await screen.findByRole('heading', { level: 1, name: 'Ana Camera Rentals' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('tab', { name: /about/i }));
    const about = screen.getByRole('tabpanel');
    expect(within(about).getByText('Cameras for events.')).toBeInTheDocument();
    expect(within(about).getByText('Mon–Sat, 9–7')).toBeInTheDocument();
    expect(within(about).queryByText(/123 Rizal/)).not.toBeInTheDocument();
  });

  it('says so when the shop is not available', async () => {
    renderApp('/app/shops/22222222-2222-4222-8222-222222222222');
    expect(await screen.findByRole('heading', { name: /couldn't find that page/i })).toBeInTheDocument();
  });
});
