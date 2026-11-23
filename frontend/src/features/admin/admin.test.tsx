import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { api } from '../../shared/api/client';
import { TEST_USER, httpError, mockSessionRestore } from '../../test/auth';
import { renderApp } from '../../test/render-app';
import type { AdminItem, AdminReport, AdminSummary, Page } from './api/admin-api';

const ADMIN = { ...TEST_USER, role: 'admin' as const, fullName: 'Ada Admin' };
const page = <T,>(results: T[]): Page<T> => ({ results, total: results.length, page: 1, pageSize: 25 });

const SUMMARY: AdminSummary = {
  users: { total: 42, flagged: 1 },
  shops: { total: 7, flagged: 0 },
  listings: { total: 30, flagged: 2 },
  rentals: { total: 12, flagged: 1 },
  rentalsOut: 3,
  openReports: 4,
  recentActions: [{ id: 'a1', action: 'item.hide', targetType: 'item', targetId: 'i1', targetLabel: 'Canon EOS 250D', note: 'Wrong photos.', adminName: 'Ada Admin', createdAt: '2026-11-22T08:00:00.000Z' }],
};

const ITEM: AdminItem = { id: 'i1', name: 'Canon EOS 250D', status: 'active', rentalRate: '500.00', rateUnit: 'day', shop: { id: 's1', name: 'Lens Lab Rentals', status: 'active' }, createdAt: '2026-11-01T00:00:00.000Z' };

const REPORT: AdminReport = {
  id: 'r1',
  reason: 'scam',
  details: 'Asked me to pay before meeting.',
  status: 'open',
  reporter: { id: 'u2', fullName: 'Ben Cruz', email: 'ben@example.com', status: 'active' },
  target: { type: 'message', id: 'm1', label: 'Message from Olivia Owner', detail: 'Send money first.' },
  subject: { type: 'user', id: 'u3', label: 'Olivia Owner', status: 'active' },
  openOnTarget: 2,
  resolvedAt: null,
  createdAt: '2026-11-22T09:00:00.000Z',
};

let get: ReturnType<typeof vi.spyOn>;
let post: ReturnType<typeof vi.spyOn>;
let patch: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  get = vi.spyOn(api, 'get').mockImplementation((async (url: string) => {
    if (url === '/admin/summary') return { data: SUMMARY };
    if (url === '/admin/items') return { data: page([ITEM]) };
    if (url === '/admin/reports') return { data: page([REPORT]) };
    throw httpError(404, 'Not found');
  }) as never);
  post = vi.spyOn(api, 'post').mockResolvedValue({ data: {} });
  patch = vi.spyOn(api, 'patch').mockResolvedValue({ data: { ...REPORT, status: 'resolved' } });
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
});
afterEach(() => vi.restoreAllMocks());

describe('admin dashboard', () => {
  it('is not found for anyone but admins', async () => {
    mockSessionRestore(true);
    renderApp('/admin');
    expect(await screen.findByRole('heading', { name: /couldn't find that page/i })).toBeInTheDocument();
    expect(get).not.toHaveBeenCalledWith('/admin/summary');
  });

  it('shows admins the platform summary and recent actions', async () => {
    mockSessionRestore(true, ADMIN);
    renderApp('/admin');
    expect(await screen.findByRole('heading', { name: 'Overview' })).toBeInTheDocument();
    expect(screen.getByText(/reports need a look/i)).toBeInTheDocument();
    expect(screen.getByText('42')).toBeInTheDocument();
    expect(screen.getByText('2 hidden')).toBeInTheDocument();
    expect(screen.getByText(/hid listing: canon eos 250d/i)).toBeInTheDocument();
    expect(within(screen.getByRole('navigation', { name: 'Admin' })).getAllByRole('link')).toHaveLength(8);
  });

  it('searches listings and hides one only with a reason', async () => {
    mockSessionRestore(true, ADMIN);
    renderApp('/admin/listings');
    const table = await screen.findByRole('table', { name: 'Listings' });
    await userEvent.type(screen.getByRole('searchbox'), 'canon');
    await userEvent.click(screen.getByRole('button', { name: 'Search' }));
    await waitFor(() => expect(get).toHaveBeenCalledWith('/admin/items', { params: { q: 'canon', page: 1 } }));

    await userEvent.click(within(table).getByRole('button', { name: 'Hide listing' }));
    const dialog = await screen.findByRole('dialog', { name: 'Hide listing' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Hide listing' }));
    expect(within(dialog).getByText(/give a short reason/i)).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();

    await userEvent.type(within(dialog).getByLabelText(/reason/i), 'Photos show a different camera.');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Hide listing' }));
    expect(post).toHaveBeenCalledWith('/admin/items/i1/hide', { note: 'Photos show a different camera.' });
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Hide listing' })).not.toBeInTheDocument());
  });

  it('shows a reported message and resolves the report', async () => {
    mockSessionRestore(true, ADMIN);
    renderApp('/admin/reports');
    const card = await screen.findByRole('listitem', { name: /scam or fraud/i });
    expect(within(card).getByText('Send money first.')).toBeInTheDocument();
    expect(within(card).getByText('2 open reports on this')).toBeInTheDocument();
    expect(within(card).getByText(/ben cruz \(ben@example.com\)/i)).toBeInTheDocument();
    expect(within(card).getByRole('button', { name: 'Suspend account' })).toBeInTheDocument();

    await userEvent.click(within(card).getByRole('button', { name: 'Resolve' }));
    const dialog = await screen.findByRole('dialog', { name: 'Resolve' });
    await userEvent.type(within(dialog).getByLabelText(/note/i), 'Account suspended.');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Resolve' }));
    expect(patch).toHaveBeenCalledWith('/admin/reports/r1', { status: 'resolved', note: 'Account suspended.' });
  });
});
