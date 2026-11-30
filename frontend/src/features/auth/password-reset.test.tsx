import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { api } from '../../shared/api/client';
import { httpError, mockSessionRestore } from '../../test/auth';
import { renderApp } from '../../test/render-app';

const TOKEN = 'a'.repeat(20) + '_-' + 'B'.repeat(21);
let post: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  vi.spyOn(api, 'get').mockImplementation(async (url: string) => ({ data: url === '/auth/config' ? { google: false } : [] }));
  post = vi.spyOn(api, 'post');
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
  mockSessionRestore(false);
});
afterEach(() => vi.restoreAllMocks());

describe('password reset', () => {
  it('asks for a link from the sign-in page, keeping the typed email', async () => {
    post.mockResolvedValue({ data: { message: 'sent' } });
    renderApp('/signin');
    await userEvent.type(await screen.findByLabelText('Email'), 'ana@example.com');
    await userEvent.click(screen.getByRole('link', { name: 'Forgot password?' }));

    expect(await screen.findByRole('heading', { level: 1, name: /forgot your password/i })).toBeInTheDocument();
    const email = screen.getByLabelText('Email');
    expect(email).toHaveValue('ana@example.com');
    await userEvent.clear(email);
    await userEvent.click(screen.getByRole('button', { name: 'Send code' }));
    expect(screen.getByText('Enter a valid email address.')).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();

    await userEvent.type(email, ' ana@example.com ');
    await userEvent.click(screen.getByRole('button', { name: 'Send code' }));
    expect(post).toHaveBeenCalledWith('/auth/password/forgot', { email: 'ana@example.com' });
    expect(await screen.findByRole('heading', { level: 1, name: 'Enter the code' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('ana@example.com');
  });

  it('sets a new password with the emailed code and asks to sign in', async () => {
    post.mockResolvedValue({ data: null });
    const { router } = renderApp('/forgot-password');
    await userEvent.type(await screen.findByLabelText('Email'), 'ana@example.com');
    await userEvent.click(screen.getByRole('button', { name: 'Send code' }));
    expect(await screen.findByRole('button', { name: /send a new code in \d+s/i })).toBeDisabled();

    await userEvent.click(screen.getByRole('button', { name: 'Save new password' }));
    expect(screen.getByText('Enter the 6-digit code from the email.')).toBeInTheDocument();

    // A pasted code keeps only its digits.
    await userEvent.type(screen.getByLabelText('6-digit code'), '482 913');
    expect(screen.getByLabelText('6-digit code')).toHaveValue('482913');
    await userEvent.type(screen.getByLabelText(/^new password$/i), 'Fresh-start-1');
    await userEvent.type(screen.getByLabelText(/confirm new password/i), 'Fresh-start-1');
    await userEvent.click(screen.getByRole('button', { name: 'Save new password' }));
    expect(post).toHaveBeenLastCalledWith('/auth/password/reset', { email: 'ana@example.com', code: '482913', password: 'Fresh-start-1' });
    await waitFor(() => expect(router.state.location.pathname).toBe('/signin'));
    expect(await screen.findByRole('status')).toHaveTextContent(/your password was changed/i);
  });

  it('shows why a code was refused', async () => {
    renderApp('/forgot-password');
    post.mockResolvedValueOnce({ data: null });
    await userEvent.type(await screen.findByLabelText('Email'), 'ana@example.com');
    await userEvent.click(screen.getByRole('button', { name: 'Send code' }));
    post.mockRejectedValueOnce(httpError(400, 'That code is wrong or has expired. Check the newest email from Renta, or ask for a new code.'));
    await userEvent.type(await screen.findByLabelText('6-digit code'), '000000');
    await userEvent.type(screen.getByLabelText(/^new password$/i), 'Fresh-start-1');
    await userEvent.type(screen.getByLabelText(/confirm new password/i), 'Fresh-start-1');
    await userEvent.click(screen.getByRole('button', { name: 'Save new password' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/wrong or has expired/i);
  });

  it('sets a new password from the emailed link, clears the token from the address and asks to sign in', async () => {
    post.mockResolvedValue({ data: null });
    const { router } = renderApp(`/reset-password#token=${TOKEN}`);
    expect(await screen.findByRole('heading', { level: 1, name: 'Choose a new password' })).toBeInTheDocument();
    await waitFor(() => expect(router.state.location.hash).toBe(''));

    await userEvent.type(screen.getByLabelText(/^new password$/i), 'Fresh-start-1');
    await userEvent.type(screen.getByLabelText(/confirm new password/i), 'Fresh-start-2');
    await userEvent.click(screen.getByRole('button', { name: 'Save new password' }));
    expect(screen.getByText("The passwords don't match.")).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();

    await userEvent.clear(screen.getByLabelText(/confirm new password/i));
    await userEvent.type(screen.getByLabelText(/confirm new password/i), 'Fresh-start-1');
    await userEvent.click(screen.getByRole('button', { name: 'Save new password' }));
    expect(post).toHaveBeenCalledWith('/auth/password/reset', { token: TOKEN, password: 'Fresh-start-1' });
    await waitFor(() => expect(router.state.location.pathname).toBe('/signin'));
    expect(await screen.findByRole('status')).toHaveTextContent(/your password was changed/i);
  });

  it('explains an expired link and offers a new one', async () => {
    post.mockRejectedValue(httpError(400, 'This reset link is invalid or has expired. Ask for a new one.'));
    renderApp(`/reset-password#token=${TOKEN}`);
    await userEvent.type(await screen.findByLabelText(/^new password$/i), 'Fresh-start-1');
    await userEvent.type(screen.getByLabelText(/confirm new password/i), 'Fresh-start-1');
    await userEvent.click(screen.getByRole('button', { name: 'Save new password' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/invalid or has expired/i);
    expect(screen.getByRole('link', { name: 'Ask for a new link' })).toHaveAttribute('href', '/forgot-password');
  });

  it('says a link without a token does not work', async () => {
    renderApp('/reset-password');
    expect(await screen.findByRole('heading', { level: 1, name: "This link doesn't work" })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ask for a new link' })).toBeInTheDocument();
  });
});
