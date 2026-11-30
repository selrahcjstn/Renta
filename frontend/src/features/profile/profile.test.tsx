import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { api, authClient } from '../../shared/api/client';
import { TEST_SESSION, TEST_USER, httpError, mockSessionRestore } from '../../test/auth';
import { renderApp } from '../../test/render-app';

let post: ReturnType<typeof vi.spyOn>;
let patch: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  vi.spyOn(api, 'get').mockResolvedValue({ data: [] });
  post = vi.spyOn(api, 'post');
  patch = vi.spyOn(api, 'patch');
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
  mockSessionRestore(true);
});
afterEach(() => vi.restoreAllMocks());

const openProfile = async () => {
  const view = renderApp('/app/profile');
  await screen.findByRole('heading', { level: 1, name: 'Ana Reyes' });
  return view;
};
const details = () => screen.getByRole('region', { name: 'Personal details' });

describe('profile', () => {
  it('turns a kind of event email off with its switch, and shows the error when saving fails', async () => {
    patch.mockResolvedValueOnce({ data: { ...TEST_USER, emailNotifications: { ...TEST_USER.emailNotifications, messages: false } } });
    await openProfile();
    const section = screen.getByRole('region', { name: 'Email notifications' });
    const messages = within(section).getByRole('switch', { name: 'Messages' });
    expect(messages).toHaveAttribute('aria-checked', 'true');

    await userEvent.click(messages);
    expect(patch).toHaveBeenCalledWith('/users/me/email-notifications', { messages: false });
    await waitFor(() => expect(messages).toHaveAttribute('aria-checked', 'false'));
    expect(within(section).getByRole('switch', { name: 'Rental requests' })).toHaveAttribute('aria-checked', 'true');

    patch.mockRejectedValueOnce(httpError(400, 'Could not save that setting.'));
    await userEvent.click(within(section).getByRole('switch', { name: 'Agreements' }));
    expect(await screen.findByText('Could not save that setting.')).toBeInTheDocument();
    expect(within(section).getByRole('switch', { name: 'Agreements' })).toHaveAttribute('aria-checked', 'true');
  });

  it('saves a new name and phone, and the page shows them', async () => {
    patch.mockResolvedValue({ data: { ...TEST_USER, fullName: 'Ana Santos', phone: '+63 917 123 4567' } });
    await openProfile();
    const save = within(details()).getByRole('button', { name: /save changes/i });
    expect(save).toBeDisabled();

    const name = within(details()).getByLabelText('Full name');
    await userEvent.clear(name);
    await userEvent.type(name, 'Ana Santos');
    await userEvent.type(within(details()).getByLabelText(/phone/i), '+63 917 123 4567');
    await userEvent.click(save);

    expect(patch).toHaveBeenCalledWith('/users/me', { fullName: 'Ana Santos', phone: '+63 917 123 4567' });
    expect(await screen.findByRole('heading', { level: 1, name: 'Ana Santos' })).toBeInTheDocument();
    expect(await screen.findByText('Your details are saved.')).toBeInTheDocument();
  });

  it('checks the phone number before sending', async () => {
    await openProfile();
    await userEvent.type(within(details()).getByLabelText(/phone/i), 'call me');
    await userEvent.click(within(details()).getByRole('button', { name: /save changes/i }));
    expect(screen.getByText(/enter a phone number/i)).toBeInTheDocument();
    expect(patch).not.toHaveBeenCalled();
  });

  it('uploads a new profile photo', async () => {
    post.mockResolvedValue({ data: { ...TEST_USER, avatarUrl: '/uploads/avatars/new.png' } });
    const { container } = await openProfile();
    const input = container.querySelector<HTMLInputElement>('input[type="file"]')!;
    await userEvent.upload(input, new File(['png'], 'me.png', { type: 'image/png' }));

    expect(post).toHaveBeenCalledWith('/users/me/avatar', expect.any(FormData));
    await waitFor(() => expect(container.querySelector('img[src$="/uploads/avatars/new.png"]')).not.toBeNull());
    expect(screen.getByRole('button', { name: /remove photo/i })).toBeInTheDocument();
  });

  it('refuses a file that is not a photo before uploading', async () => {
    const { container } = await openProfile();
    const input = container.querySelector<HTMLInputElement>('input[type="file"]')!;
    await userEvent.upload(input, new File(['%PDF'], 'cv.pdf', { type: 'application/pdf' }), { applyAccept: false });
    expect(await screen.findByText(/choose a jpeg, png or webp photo/i)).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
  });
});

describe('password', () => {
  const CHALLENGE = '7d2f0c1e-1111-4222-8333-444455556666';
  const startChange = async (current: string, password: string, confirm = password) => {
    await openProfile();
    await userEvent.click(screen.getByRole('button', { name: /change password/i }));
    await userEvent.type(screen.getByLabelText('Current password'), current);
    await userEvent.type(screen.getByLabelText('New password'), password);
    await userEvent.type(screen.getByLabelText('Confirm new password'), confirm);
    await userEvent.click(screen.getByRole('button', { name: 'Send code' }));
  };

  it('checks that the new passwords match before sending anything', async () => {
    await startChange('Rentals-2026', 'Brand-new-2026', 'Brand-new-2025');
    expect(screen.getByText("The passwords don't match.")).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
  });

  it('shows the server message when the current password is wrong', async () => {
    post.mockRejectedValue(httpError(400, 'Your current password is incorrect.', ['currentPassword is incorrect']));
    await startChange('nope', 'Brand-new-2026');
    expect(await screen.findByRole('alert')).toHaveTextContent('Your current password is incorrect.');
    expect(post).toHaveBeenCalledWith('/auth/password/code', { currentPassword: 'nope', newPassword: 'Brand-new-2026' });
    expect(screen.queryByLabelText('6-digit code')).not.toBeInTheDocument();
  });

  it('changes it only after the emailed code, and lets a wrong code be tried again', async () => {
    post.mockResolvedValueOnce({ data: { codeRequired: true, challengeId: CHALLENGE } });
    await startChange('Rentals-2026', 'Brand-new-2026');
    expect(await screen.findByText(/we sent a 6-digit code to/i)).toHaveTextContent(TEST_USER.email);
    expect(post).toHaveBeenCalledTimes(1);

    post.mockRejectedValueOnce(httpError(400, 'That code is wrong or has expired. Check the newest email from Renta, or send a new code.'));
    await userEvent.type(screen.getByLabelText('6-digit code'), '000000');
    await userEvent.click(screen.getByRole('button', { name: 'Confirm and change password' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('That code is wrong or has expired.');
    expect(screen.getByLabelText('6-digit code')).toHaveValue('');

    post.mockResolvedValueOnce({ data: TEST_USER });
    await userEvent.type(screen.getByLabelText('6-digit code'), '482913');
    await userEvent.click(screen.getByRole('button', { name: 'Confirm and change password' }));
    expect(post).toHaveBeenLastCalledWith('/auth/password', { currentPassword: 'Rentals-2026', newPassword: 'Brand-new-2026', challengeId: CHALLENGE, code: '482913' });
    expect(await screen.findByText('Password changed. Other devices were signed out.')).toBeInTheDocument();
    expect(screen.queryByLabelText('6-digit code')).not.toBeInTheDocument();
  });

  it('goes back to the passwords from the code step', async () => {
    post.mockResolvedValueOnce({ data: { codeRequired: true, challengeId: CHALLENGE } });
    await startChange('Rentals-2026', 'Brand-new-2026');
    await userEvent.click(await screen.findByRole('button', { name: 'Back' }));
    expect(screen.getByLabelText('New password')).toHaveValue('Brand-new-2026');
  });

  it('lets a Google-only account set a first password with a code', async () => {
    vi.spyOn(authClient, 'post').mockResolvedValue({ data: { ...TEST_SESSION, user: { ...TEST_USER, hasPassword: false, googleLinked: true } } });
    post.mockResolvedValueOnce({ data: { codeRequired: true, challengeId: CHALLENGE } });
    post.mockResolvedValueOnce({ data: { ...TEST_USER, hasPassword: true, googleLinked: true } });
    await openProfile();
    expect(screen.getByText('Not set')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /set a password/i }));
    expect(screen.queryByLabelText('Current password')).not.toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('New password'), 'First-pass-2026');
    await userEvent.type(screen.getByLabelText('Confirm new password'), 'First-pass-2026');
    await userEvent.click(screen.getByRole('button', { name: 'Send code' }));
    await userEvent.type(await screen.findByLabelText('6-digit code'), '482913');
    await userEvent.click(screen.getByRole('button', { name: 'Confirm and change password' }));
    expect(post).toHaveBeenLastCalledWith('/auth/password', { currentPassword: undefined, newPassword: 'First-pass-2026', challengeId: CHALLENGE, code: '482913' });
    expect(await screen.findByText('On')).toBeInTheDocument();
  });
});

describe('deactivation', () => {
  it('asks for confirmation, then signs out and leaves the page', async () => {
    post.mockResolvedValue({ data: undefined });
    const { router } = await openProfile();
    await userEvent.click(screen.getByRole('button', { name: /deactivate account/i }));
    const sheet = screen.getByRole('dialog', { name: /deactivate your account/i });
    await userEvent.type(within(sheet).getByLabelText('Password'), 'Rentals-2026');
    await userEvent.click(within(sheet).getByRole('button', { name: /deactivate account/i }));

    expect(post).toHaveBeenCalledWith('/auth/deactivate', { password: 'Rentals-2026' });
    await waitFor(() => expect(router.state.location.pathname).toBe('/app'));
  });

  it('explains why when it is refused', async () => {
    post.mockRejectedValue(httpError(409, 'Finish or cancel your open rental requests before deactivating your account.'));
    await openProfile();
    await userEvent.click(screen.getByRole('button', { name: /deactivate account/i }));
    const sheet = screen.getByRole('dialog', { name: /deactivate your account/i });
    await userEvent.type(within(sheet).getByLabelText('Password'), 'Rentals-2026');
    await userEvent.click(within(sheet).getByRole('button', { name: /deactivate account/i }));
    expect(await within(sheet).findByRole('alert')).toHaveTextContent(/open rental requests/);
  });
});

describe('profile shortcuts', () => {
  const ADMIN = { ...TEST_USER, role: 'admin' as const };
  const shopAnswer = (hasShop: boolean) =>
    vi.spyOn(api, 'get').mockImplementation((async (url: string) => {
      if (url === '/shops/mine') {
        if (hasShop) return { data: { id: 's1', name: 'Lens Lab Rentals' } };
        throw httpError(404, 'No shop');
      }
      return { data: [] };
    }) as never);

  it('invites an admin without a shop to open one, next to the admin dashboard', async () => {
    mockSessionRestore(true, ADMIN);
    shopAnswer(false);
    await openProfile();
    expect(screen.getByRole('link', { name: /admin dashboard/i })).toHaveAttribute('href', '/admin');
    expect(await screen.findByRole('link', { name: /rent out things you own/i })).toHaveAttribute('href', '/app/owner/setup');
    expect(screen.queryByRole('link', { name: /manage your shop/i })).not.toBeInTheDocument();
  });

  it('gives an admin who has a shop the shop dashboard', async () => {
    mockSessionRestore(true, ADMIN);
    shopAnswer(true);
    await openProfile();
    expect(await screen.findByRole('link', { name: /manage your shop/i })).toHaveAttribute('href', '/app/owner');
  });
});
