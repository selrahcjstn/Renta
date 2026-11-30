import { AxiosError, type AxiosResponse } from 'axios';
import { authClient } from '../shared/api/client';
import { tokenStore } from '../shared/api/token-store';
import type { Session, SessionUser } from '../shared/api/types';

export const TEST_USER: SessionUser = {
  id: '00000000-0000-4000-8000-000000000001',
  email: 'ana@example.com',
  fullName: 'Ana Reyes',
  phone: null,
  avatarUrl: null,
  role: 'renter',
  hasPassword: true,
  googleLinked: false,
  emailNotifications: { requests: true, agreements: true, reminders: true, messages: true },
  createdAt: '2026-11-01T00:00:00.000Z',
};

export const TEST_SESSION: Session = { accessToken: 'test-access-token', user: TEST_USER };

/** An axios error with a status and the API's error body. */
export function httpError(status: number, message: string, errors: string[] = []): AxiosError {
  const response = { status, data: { statusCode: status, message, errors }, headers: {}, statusText: '', config: {} } as AxiosResponse;
  return new AxiosError(message, String(status), undefined, undefined, response);
}

/**
 * Decides what the session restore on page load returns: a signed-in user, or a 401 (signed out).
 * The restore is the only call made through `authClient`. Pass a user to sign in as someone else.
 */
export function mockSessionRestore(signedIn: boolean, user: SessionUser = TEST_USER) {
  tokenStore.set(null);
  return vi
    .spyOn(authClient, 'post')
    .mockImplementation(async () => {
      if (signedIn) return { data: { ...TEST_SESSION, user } };
      throw httpError(401, 'Your session has ended. Please sign in again.');
    });
}
