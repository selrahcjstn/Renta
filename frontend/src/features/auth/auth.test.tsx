import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { api } from '../../shared/api/client';
import { tokenStore } from '../../shared/api/token-store';
import { TEST_SESSION, httpError, mockSessionRestore } from '../../test/auth';
import { renderApp } from '../../test/render-app';

let getSpy: ReturnType<typeof vi.spyOn>;
let postSpy: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  getSpy = vi.spyOn(api, 'get').mockImplementation(async (url: string) => ({ data: url === '/auth/config' ? { google: false } : [] }));
  postSpy = vi.spyOn(api, 'post');
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
});
afterEach(() => vi.restoreAllMocks());

const fill = async (label: RegExp | string, value: string) => userEvent.type(screen.getByLabelText(label), value);

describe('signed-out visitors', () => {
  beforeEach(() => {
    mockSessionRestore(false);
  });

  it('can browse public pages', async () => {
    renderApp('/app/search');
    expect(await screen.findByRole('heading', { level: 1, name: /browse rentals/i })).toBeInTheDocument();
  });

  it('are sent to sign in from a protected page, then returned to it', async () => {
    postSpy.mockResolvedValue({ data: TEST_SESSION });
    const { router } = renderApp('/app/rentals/r-1042');
    expect(await screen.findByRole('heading', { level: 1, name: /welcome back/i })).toBeInTheDocument();

    await fill('Email', 'ana@example.com');
    await fill('Password', 'rentals2026');
    await userEvent.click(screen.getByRole('button', { name: /^sign in$/i }));

    await waitFor(() => expect(router.state.location.pathname).toBe('/app/rentals/r-1042'));
    expect(postSpy).toHaveBeenCalledWith('/auth/login', { email: 'ana@example.com', password: 'rentals2026' });
    expect(tokenStore.get()).toBe('test-access-token');
  });

  it('confirm a new browser with the emailed code, then go where they were headed', async () => {
    const CHALLENGE = '6f1c5a4e-0000-4000-8000-000000000001';
    postSpy.mockImplementation(async (url: string) => {
      if (url === '/auth/login') return { status: 202, data: { codeRequired: true, challengeId: CHALLENGE } };
      if (url === '/auth/login/verify') return { data: TEST_SESSION };
      throw new Error(`unexpected ${url}`);
    });
    const { router } = renderApp('/app/rentals/r-1042');
    await screen.findByRole('heading', { level: 1, name: /welcome back/i });
    await fill('Email', 'ana@example.com');
    await fill('Password', 'rentals2026');
    await userEvent.click(screen.getByRole('button', { name: /^sign in$/i }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Check your email' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('ana@example.com');
    expect(screen.getByRole('button', { name: /send a new code in \d+s/i })).toBeDisabled();
    expect(tokenStore.get()).toBeNull();

    await userEvent.click(screen.getByRole('button', { name: 'Confirm and sign in' }));
    expect(screen.getByText('Enter the 6-digit code from the email.')).toBeInTheDocument();
    await fill('6-digit code', '482 913');
    await userEvent.click(screen.getByRole('button', { name: 'Confirm and sign in' }));

    expect(postSpy).toHaveBeenLastCalledWith('/auth/login/verify', { challengeId: CHALLENGE, code: '482913' });
    await waitFor(() => expect(router.state.location.pathname).toBe('/app/rentals/r-1042'));
    expect(tokenStore.get()).toBe('test-access-token');
  });

  it('see why a sign-in code was refused, and can go back to use another account', async () => {
    postSpy.mockImplementation(async (url: string) => {
      if (url === '/auth/login') return { status: 202, data: { codeRequired: true, challengeId: 'c-1' } };
      throw httpError(400, 'That code is wrong or has expired. Check the newest email from Renta, or sign in again.');
    });
    renderApp('/signin');
    await screen.findByRole('heading', { name: /welcome back/i });
    await fill('Email', 'ana@example.com');
    await fill('Password', 'rentals2026');
    await userEvent.click(screen.getByRole('button', { name: /^sign in$/i }));
    await screen.findByLabelText('6-digit code');
    await fill('6-digit code', '000000');
    await userEvent.click(screen.getByRole('button', { name: 'Confirm and sign in' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/wrong or has expired/i);

    await userEvent.click(screen.getByRole('button', { name: 'Use a different account' }));
    expect(await screen.findByRole('heading', { level: 1, name: /welcome back/i })).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toHaveValue('ana@example.com');
    expect(screen.getByLabelText('Password')).toHaveValue('');
  });

  it('see the server message when the password is wrong, and can try again', async () => {
    postSpy.mockRejectedValue(httpError(401, 'Invalid email or password'));
    renderApp('/signin');
    await screen.findByRole('heading', { name: /welcome back/i });
    await fill('Email', 'ana@example.com');
    await fill('Password', 'nope');
    await userEvent.click(screen.getByRole('button', { name: /^sign in$/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
    expect(screen.getByRole('button', { name: /^sign in$/i })).toBeEnabled();
  });

  it('get field errors before anything is sent', async () => {
    renderApp('/signup');
    await screen.findByRole('heading', { name: /create your account/i });
    await fill('Email', 'ana@');
    await fill('Password', 'short');
    await userEvent.click(screen.getByRole('button', { name: /create account/i }));
    expect(screen.getByText('Enter your name.')).toBeInTheDocument();
    expect(screen.getByText('Enter a valid email address.')).toBeInTheDocument();
    expect(screen.getByText(/8 or more characters with a letter and a number\.$/, { selector: 'p[id$="-error"]' })).toBeInTheDocument();
    expect(postSpy).not.toHaveBeenCalled();
  });

  it('can create an account and land in the app', async () => {
    postSpy.mockResolvedValue({ data: TEST_SESSION });
    const { router } = renderApp('/signup');
    await screen.findByRole('heading', { name: /create your account/i });
    await fill('Full name', 'Ana Reyes');
    await fill('Email', 'ana@example.com');
    await fill('Password', 'rentals-2026');
    expect(screen.getByText('Strong')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /create account/i }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/app'));
    expect(postSpy).toHaveBeenCalledWith('/auth/register', { fullName: 'Ana Reyes', email: 'ana@example.com', password: 'rentals-2026' });
  });

  it('see a clear message when the email is already registered', async () => {
    postSpy.mockRejectedValue(httpError(409, 'An account with this email already exists. Try signing in instead.'));
    renderApp('/signup');
    await screen.findByRole('heading', { name: /create your account/i });
    await fill('Full name', 'Ana Reyes');
    await fill('Email', 'ana@example.com');
    await fill('Password', 'rentals2026');
    await userEvent.click(screen.getByRole('button', { name: /create account/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/already exists/);
  });

  it('see the Google button as unavailable when it is not configured', async () => {
    renderApp('/signin');
    expect(await screen.findByText(/google sign-in is not set up yet/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /continue with google/i })).toBeDisabled();
    expect(getSpy).toHaveBeenCalledWith('/auth/config');
  });

  it('see a sign-in button in the app header', async () => {
    renderApp('/app/search');
    expect(await screen.findByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/signin');
  });
});

describe('signed-in users', () => {
  beforeEach(() => {
    mockSessionRestore(true);
  });

  it('are kept away from the sign-in page', async () => {
    const { router } = renderApp('/signin');
    await waitFor(() => expect(router.state.location.pathname).toBe('/app'));
  });

  it('see themselves in the header and on the profile', async () => {
    renderApp('/app/profile');
    expect(await screen.findByRole('heading', { level: 1, name: 'Ana Reyes' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /your profile, ana reyes/i })).toBeInTheDocument();
    expect(screen.getByText('ana@example.com')).toBeInTheDocument();
  });

  it('can sign out, which revokes the session and clears the token', async () => {
    postSpy.mockResolvedValue({ data: undefined });
    const { router } = renderApp('/app/profile');
    await userEvent.click(await screen.findByRole('button', { name: /sign out/i }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/app'));
    expect(postSpy).toHaveBeenCalledWith('/auth/logout');
    expect(tokenStore.get()).toBeNull();
    expect(await screen.findByRole('link', { name: 'Sign in' })).toBeInTheDocument();

    // Later visits to sign-in-only pages ask to sign in again rather than going home.
    await router.navigate('/app/messages');
    await waitFor(() => expect(router.state.location.pathname).toBe('/signin'));
  });
});
