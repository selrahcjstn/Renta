import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { refreshSession } from '../../../shared/api/refresh';
import { sessionEvents, tokenStore } from '../../../shared/api/token-store';
import type { Session, SessionUser } from '../../../shared/api/types';
import * as authApi from '../api/auth-api';
import { AuthContext, type AuthContextValue, type AuthState } from './auth-context';

/** Queries that do not depend on who is signed in, kept when the user signs out. */
const PUBLIC_QUERIES = new Set(['categories', 'auth-config']);

/**
 * Holds the signed-in user in memory. The access token lives in `tokenStore` (memory only), so a
 * reload starts in "restoring" and asks the server for a new token with the httpOnly refresh cookie.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [state, setState] = useState<AuthState>({ status: 'restoring' });

  useEffect(() => {
    let current = true;
    // Shared in-flight refresh: StrictMode runs this effect twice, and two refreshes would look like a replay.
    refreshSession().then(
      ({ user }) => {
        if (current) setState({ status: 'authenticated', user });
      },
      () => {
        if (current) setState({ status: 'unauthenticated' });
      },
    );
    return () => {
      current = false;
    };
  }, []);

  useEffect(
    () =>
      sessionEvents.onExpired(() => {
        tokenStore.set(null);
        setState({ status: 'unauthenticated' });
      }),
    [],
  );

  const start = useCallback((session: Session) => {
    tokenStore.set(session.accessToken);
    setState({ status: 'authenticated', user: session.user });
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      const answer = await authApi.login(email, password);
      if ('codeRequired' in answer) return { challengeId: answer.challengeId };
      start(answer);
      return null;
    },
    [start],
  );
  const verifySignInCode = useCallback(
    async (challengeId: string, code: string) => start(await authApi.verifySignInCode(challengeId, code)),
    [start],
  );
  const register = useCallback(
    async (input: { fullName: string; email: string; password: string }) => start(await authApi.register(input)),
    [start],
  );
  const loginWithGoogle = useCallback(
    async (credential: string) => start(await authApi.loginWithGoogle(credential)),
    [start],
  );

  const logout = useCallback(async (fromPath?: string) => {
    try {
      await authApi.logout();
    } catch {
      // The server could not be told (offline, for example). The local session still ends.
    } finally {
      tokenStore.set(null);
      queryClient.removeQueries({ predicate: (query) => !PUBLIC_QUERIES.has(String(query.queryKey[0])) });
      setState({ status: 'unauthenticated', signedOutFrom: fromPath });
    }
  }, [queryClient]);

  const setUser = useCallback((user: SessionUser) => {
    setState((current) => (current.status === 'authenticated' ? { status: 'authenticated', user } : current));
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ ...state, login, verifySignInCode, register, loginWithGoogle, logout, setUser }),
    [state, login, verifySignInCode, register, loginWithGoogle, logout, setUser],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}
