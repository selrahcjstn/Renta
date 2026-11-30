import { useQuery } from '@tanstack/react-query';
import { api } from '../../../shared/api/client';
import type { Session } from '../../../shared/api/types';

export async function register(input: { fullName: string; email: string; password: string }): Promise<Session> {
  const { data } = await api.post<Session>('/auth/register', input);
  return data;
}

/** A correct password from a browser Renta doesn't remember: a code was emailed for this sign-in. */
export interface CodeRequired {
  codeRequired: true;
  challengeId: string;
}

/** Signs in, or answers that the emailed code is needed first (PRD AUTH-08). */
export async function login(email: string, password: string): Promise<Session | CodeRequired> {
  const { data } = await api.post<Session | CodeRequired>('/auth/login', { email, password });
  return data;
}

/** Finishes a sign-in with the emailed code. The server remembers this browser for 30 days. */
export async function verifySignInCode(challengeId: string, code: string): Promise<Session> {
  const { data } = await api.post<Session>('/auth/login/verify', { challengeId, code });
  return data;
}

/** Emails a new sign-in code. The old one stops working; the answer carries the new challenge. */
export async function resendSignInCode(challengeId: string): Promise<CodeRequired> {
  const { data } = await api.post<CodeRequired>('/auth/login/resend', { challengeId });
  return data;
}

/** Exchanges the ID token from Google Identity Services for a Renta session. */
export async function loginWithGoogle(credential: string): Promise<Session> {
  const { data } = await api.post<Session>('/auth/google', { credential });
  return data;
}

/** Revokes the refresh cookie. Works without an access token, so it also ends expired sessions. */
export async function logout(): Promise<void> {
  await api.post('/auth/logout');
}

/** Asks for a reset code and link by email. The answer is the same whether or not the email has an account. */
export async function requestPasswordReset(email: string): Promise<void> {
  await api.post('/auth/password/forgot', { email });
}

/** Sets a new password with the token from the emailed link. Signs out every device. */
export async function resetPassword(token: string, password: string): Promise<void> {
  await api.post('/auth/password/reset', { token, password });
}

/** Sets a new password with the 6-digit code from the email. Signs out every device. */
export async function resetPasswordWithCode(email: string, code: string, password: string): Promise<void> {
  await api.post('/auth/password/reset', { email, code, password });
}

/** Whether the server has Google sign-in configured. */
export function useAuthConfig() {
  return useQuery({
    queryKey: ['auth-config'],
    queryFn: async () => (await api.get<{ google: boolean }>('/auth/config')).data,
    staleTime: Infinity,
    retry: false,
  });
}
