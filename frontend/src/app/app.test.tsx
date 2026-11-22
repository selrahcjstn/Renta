import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { api } from '../shared/api/client';
import { mockSessionRestore } from '../test/auth';
import { renderApp } from '../test/render-app';

const CATEGORIES = [
  { id: '1', name: 'Cameras', slug: 'cameras', icon: 'camera' },
  { id: '2', name: 'Tools', slug: 'tools', icon: 'wrench' },
];

let getSpy: ReturnType<typeof vi.spyOn>;

// These tests cover the pages themselves, so a user is signed in; auth.test.tsx covers signed-out visits.
beforeEach(() => {
  getSpy = vi.spyOn(api, 'get').mockResolvedValue({ data: CATEGORIES });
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

  it('offers a retry when categories cannot be loaded', async () => {
    getSpy.mockRejectedValue(new Error('offline'));
    renderApp('/app');
    expect(await screen.findByText(/couldn't load categories/i, {}, { timeout: 4000 })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /try again/i })).toBeInTheDocument();
  });
});

describe('search', () => {
  it('filters to available items only and says when nothing matches', async () => {
    renderApp('/app/search?q=drone');
    expect(await screen.findByRole('link', { name: /dji mini 3/i })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('checkbox', { name: /available only/i }));
    expect(await screen.findByRole('heading', { name: /nothing nearby yet/i })).toBeInTheDocument();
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
