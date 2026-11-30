import { useQuery } from '@tanstack/react-query';
import { api } from '../../../shared/api/client';
import type { Session } from '../../../shared/api/types';

export async function register(input: { fullName: string; email: string; password: string }): Promise<Session> {
  const { data } = await api.post<Session>('/auth/register', input);
  return data;
}

export async function login(email: string, password: string): Promise<Session> {
  const { data } = await api.post<Session>('/auth/login', { email, password });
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
