import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { api } from '../../shared/api/client';
import { renderApp } from '../../test/render-app';

beforeEach(() => {
  vi.spyOn(api, 'get').mockResolvedValue({ data: [] });
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
});
afterEach(() => vi.restoreAllMocks());

const openLanding = async () => {
  const view = renderApp('/');
  await screen.findByRole('heading', { level: 1, name: /right around you/i });
  return view;
};

describe('landing page', () => {
  it('searches from the hero into the app', async () => {
    const { router } = await openLanding();
    await userEvent.type(screen.getByLabelText(/what do you want to rent/i), 'tent{enter}');
    await waitFor(() => expect(router.state.location.pathname).toBe('/app/search'));
    expect(router.state.location.search).toBe('?q=tent');
  });

  it('links the main call to action into the app', async () => {
    await openLanding();
    const links = screen.getAllByRole('link', { name: /open the app/i });
    expect(links[0]).toHaveAttribute('href', '/app');
  });

  it('filters the live discovery demo by category and radius', async () => {
    await openLanding();
    const group = screen.getByRole('group', { name: 'Category' });
    await userEvent.click(within(group).getByRole('button', { name: 'Outdoor' }));
    expect(screen.getByText(/items? within 10 km/i)).toHaveTextContent('2 items within 10 km');

    // Shrinking the radius to 1 km leaves no outdoor shop in range.
    fireEvent.change(screen.getByLabelText('Search radius'), { target: { value: '1' } });
    expect(await screen.findByText(/nothing nearby yet/i)).toBeInTheDocument();
  });

  it('walks through the four steps when a step is chosen', async () => {
    await openLanding();
    const tabs = screen.getByRole('tablist', { name: 'Steps' });
    const agree = within(tabs).getByRole('tab', { name: /agree on the details/i });
    await userEvent.click(agree);
    expect(agree).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tabpanel', { name: /agree on the details/i })).toHaveTextContent('Agreement v2');
  });

  it('confirms the demo agreement only after both sides acknowledge', async () => {
    await openLanding();
    await userEvent.click(within(screen.getByRole('tablist', { name: 'Steps' })).getByRole('tab', { name: /agree/i }));
    expect(screen.getByText('Waiting for both sides')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /owner: tap to acknowledge/i }));
    expect(screen.getByText('Agreement confirmed')).toBeInTheDocument();
  });

  it('switches between renters and owners, and updates the estimate exactly', async () => {
    await openLanding();
    expect(screen.getByText('₱1,000.00')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('tab', { name: /i have things to lend/i }));
    const rate = screen.getByLabelText(/your daily rate/i);
    await userEvent.clear(rate);
    await userEvent.type(rate, '0.10');
    // 0.10 × 8 days — exact, with no floating-point drift.
    expect(screen.getByText('₱0.80')).toBeInTheDocument();
  });

  it("changes Pip's mood", async () => {
    await openLanding();
    await userEvent.click(screen.getByRole('radio', { name: 'Success' }));
    expect(screen.getByRole('img', { name: /pip, success pose/i })).toBeInTheDocument();
  });

  it('opens and closes FAQ answers', async () => {
    await openLanding();
    const question = screen.getByRole('button', { name: /do i have to share my location/i });
    expect(question).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(question);
    expect(question).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText(/never shown to shop owners/i)).toBeVisible();
  });
});
