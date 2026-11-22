import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { api } from '../shared/api/client';
import { httpError, mockSessionRestore } from '../test/auth';
import { renderApp } from '../test/render-app';

const CATEGORIES = [
  { id: '1', name: 'Cameras', slug: 'cameras', icon: 'camera' },
  { id: '2', name: 'Tools', slug: 'tools', icon: 'wrench' },
];

const SHOP = {
  id: 'f64b8dcb-13f3-4323-b037-7065515c32f0',
  name: 'Lens Lab Rentals',
  providerType: 'business',
  description: null,
  logoUrl: null,
  area: 'Santo Niño, Malolos, Bulacan',
  latitude: 14.8466,
  longitude: 120.8132,
  distanceKm: 0.41,
  activeListings: 2,
  createdAt: '2026-11-20T08:00:00.000Z',
};

const DRONE = {
  id: '1b8f0e1e-5c1a-4b7e-9a51-1f0c0a6d2b11',
  name: 'DJI Mini 3 drone',
  rentalRate: '800.00',
  rateUnit: 'day',
  status: 'unavailable',
  category: CATEGORIES[0],
  coverUrl: null,
  shop: { id: SHOP.id, name: SHOP.name, area: SHOP.area, logoUrl: null, latitude: SHOP.latitude, longitude: SHOP.longitude },
  distanceKm: 0.41,
  createdAt: '2026-11-21T08:00:00.000Z',
};

const page = (results: unknown[]) => ({ results, total: results.length, page: 1, pageSize: 24 });

type Params = Record<string, unknown> | undefined;
let getSpy: ReturnType<typeof vi.spyOn>;

/** Answers each endpoint the discovery pages call, like the real API. */
function mockApi(url: string, config?: { params?: Params }) {
  const params = config?.params ?? {};
  if (url === '/categories') return Promise.resolve({ data: CATEGORIES });
  if (url === '/shops') return Promise.resolve({ data: page([SHOP]) });
  if (url === '/items') return Promise.resolve({ data: page(params.availableOnly ? [] : [DRONE]) });
  return Promise.reject(httpError(404, 'Not found'));
}

// These tests cover the pages themselves, so a user is signed in; auth.test.tsx covers signed-out visits.
beforeEach(() => {
  getSpy = vi.spyOn(api, 'get').mockImplementation(mockApi as never);
  mockSessionRestore(true);
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
});
afterEach(() => vi.restoreAllMocks());

describe('routes', () => {
  it.each([
    ['/welcome', /find what you need/i],
    ['/app', /what do you need today/i],
    ['/app/explore', /explore shops on the map/i],
    ['/app/search?q=camera', /results for/i],
    ['/app/shops/techrental-hub', /techrental hub/i],
    ['/app/items/canon-eos-250d', /canon eos 250d/i],
    ['/app/items/canon-eos-250d/request', /request to rent/i],
    ['/app/messages', /^messages$/i],
    ['/app/messages/c-techrental', /techrental hub/i],
    ['/app/rentals', /my rentals/i],
    ['/app/rentals/r-1042', /rental tracking/i],
    ['/app/profile', /ana reyes/i],
    ['/app/nowhere', /couldn't find that page/i],
    ['/nowhere', /couldn't find that page/i],
    ['/', /right around you/i],
  ])('%s renders its page', async (path, heading) => {
    renderApp(path);
    expect(await screen.findByRole('heading', { level: 1, name: heading })).toBeInTheDocument();
  });

  it('shows a not-found page for an unknown item', async () => {
    renderApp('/app/items/does-not-exist');
    expect(await screen.findByRole('heading', { name: /couldn't find that page/i })).toBeInTheDocument();
  });
});

describe('home', () => {
  it('loads categories from the API and opens search filtered by one', async () => {
    const { router } = renderApp('/app');
    const group = await screen.findByRole('group', { name: 'Categories' });
    await userEvent.click(within(group).getByRole('button', { name: /tools/i }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/app/search'));
    expect(router.state.location.search).toBe('?category=tools');
    expect(getSpy).toHaveBeenCalledWith('/categories');
  });

  it('shows nearby shops and new listings from the API, measured from the selected place', async () => {
    renderApp('/app');
    expect(await screen.findByRole('link', { name: 'Lens Lab Rentals' })).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: /dji mini 3 drone/i })).toBeInTheDocument();
    expect(getSpy).toHaveBeenCalledWith('/shops', { params: { radiusKm: 25, pageSize: 8, lat: 14.8433, lng: 120.8114 } });
    expect(getSpy).toHaveBeenCalledWith('/items', { params: expect.objectContaining({ sort: 'newest', page: 1 }) });
  });

  it('offers a retry when categories cannot be loaded', async () => {
    getSpy.mockImplementation(((url: string, config?: { params?: Params }) =>
      url === '/categories' ? Promise.reject(new Error('offline')) : mockApi(url, config)) as never);
    renderApp('/app');
    expect(await screen.findByText(/couldn't load categories/i, {}, { timeout: 4000 })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /try again/i })).toBeInTheDocument();
  });
});

describe('search', () => {
  it('filters to available items only and says when nothing matches', async () => {
    renderApp('/app/search?q=drone');
    expect(await screen.findByRole('link', { name: /dji mini 3/i })).toBeInTheDocument();
    expect(getSpy).toHaveBeenCalledWith('/items', { params: expect.objectContaining({ q: 'drone', sort: 'relevance', page: 1 }) });
    await userEvent.click(screen.getByRole('checkbox', { name: /available only/i }));
    expect(await screen.findByRole('heading', { name: /nothing nearby yet/i })).toBeInTheDocument();
    expect(getSpy).toHaveBeenCalledWith('/items', { params: expect.objectContaining({ availableOnly: true }) });
  });

  it('shows shops whose name matches above the items', async () => {
    renderApp('/app/search?q=lens');
    const shops = await screen.findByRole('region', { name: 'Shops' });
    expect(within(shops).getByRole('link', { name: 'Lens Lab Rentals' })).toBeInTheDocument();
    expect(getSpy).toHaveBeenCalledWith('/shops', { params: expect.objectContaining({ q: 'lens', pageSize: 4 }) });
  });

  it('filters by a price range once both amounts are valid and in order', async () => {
    const { router } = renderApp('/app/search');
    const low = await screen.findByLabelText('Lowest rate');
    const high = screen.getByLabelText('Highest rate');
    await userEvent.type(high, '100{enter}');
    await userEvent.type(low, '500{enter}');
    expect(screen.getByText(/lowest rate is above the highest/i)).toBeInTheDocument();
    expect(router.state.location.search).toBe('?max=100');
    await userEvent.clear(low);
    await userEvent.type(low, '50{enter}');
    await waitFor(() => expect(router.state.location.search).toBe('?max=100&min=50'));
    expect(getSpy).toHaveBeenCalledWith('/items', { params: expect.objectContaining({ minRate: '50', maxRate: '100' }) });
    await userEvent.clear(low);
    await userEvent.type(low, '5.555{enter}');
    expect(screen.getByText(/enter amounts such as 500/i)).toBeInTheDocument();
  });

  it('offers a retry when the search fails', async () => {
    getSpy.mockImplementation(((url: string, config?: { params?: Params }) =>
      url === '/items' ? Promise.reject(new Error('offline')) : mockApi(url, config)) as never);
    renderApp('/app/search?q=drone');
    expect(await screen.findByText(/couldn't load rentals/i, {}, { timeout: 4000 })).toBeInTheDocument();
  });
});

describe('explore', () => {
  it('lists the shops within the chosen radius', async () => {
    renderApp('/app/explore');
    expect(await screen.findByText(/1 shop within 25 km/i)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: '10 km' }));
    expect(await screen.findByText(/1 shop within 10 km/i)).toBeInTheDocument();
    expect(getSpy).toHaveBeenCalledWith('/shops', { params: expect.objectContaining({ radiusKm: 10 }) });
    await userEvent.click(screen.getByRole('button', { name: /show as list/i }));
    expect(await screen.findByRole('link', { name: 'Lens Lab Rentals' })).toBeInTheDocument();
  });
});

describe('item card', () => {
  it('lets the favorite button work on its own without opening the item', async () => {
    const { router } = renderApp('/app/shops/techrental-hub');
    const save = await screen.findByRole('button', { name: /save canon eos 250d/i });
    await userEvent.click(save);
    expect(save).toHaveAttribute('aria-pressed', 'true');
    expect(router.state.location.pathname).toBe('/app/shops/techrental-hub');
  });
});

describe('rental request', () => {
  it('blocks a return before pickup and explains why', async () => {
    renderApp('/app/items/canon-eos-250d/request');
    const ret = await screen.findByLabelText('Return');
    await userEvent.clear(ret);
    await userEvent.type(ret, '2020-01-01T10:00');
    await userEvent.click(screen.getByRole('button', { name: /send request/i }));
    await waitFor(() => expect(screen.getByText(/return must be after pickup/i)).toBeInTheDocument());
    expect(ret).toHaveAttribute('aria-invalid', 'true');
  });

  it('states that the estimate is not a payment', async () => {
    renderApp('/app/items/canon-eos-250d/request');
    expect(await screen.findByText(/this is an estimate, not a charge/i)).toBeInTheDocument();
  });
});

describe('messages', () => {
  it('adds a sent message to the conversation', async () => {
    renderApp('/app/messages/c-kampo');
    const box = await screen.findByLabelText(/message kampo outdoor rentals/i);
    await userEvent.type(box, 'See you Saturday!{enter}');
    expect(within(screen.getByRole('log')).getByText('See you Saturday!')).toBeInTheDocument();
    expect(box).toHaveValue('');
  });
});
