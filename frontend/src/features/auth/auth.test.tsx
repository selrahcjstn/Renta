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
