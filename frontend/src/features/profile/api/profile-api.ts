import { api } from '../../../shared/api/client';
import type { EmailNotifications, SessionUser } from '../../../shared/api/types';

export async function updateProfile(changes: { fullName?: string; phone?: string | null }): Promise<SessionUser> {
  return (await api.patch<SessionUser>('/users/me', changes)).data;
}

/** Turns kinds of event email on or off. */
export async function updateEmailNotifications(changes: Partial<EmailNotifications>): Promise<SessionUser> {
  return (await api.patch<SessionUser>('/users/me/email-notifications', changes)).data;
}

export async function uploadAvatar(file: File): Promise<SessionUser> {
  const form = new FormData();
  form.append('file', file);
  return (await api.post<SessionUser>('/users/me/avatar', form)).data;
}

export async function removeAvatar(): Promise<SessionUser> {
  return (await api.delete<SessionUser>('/users/me/avatar')).data;
}

/** The passwords of a change; no current one when a Google-only account sets its first. */
export interface PasswordChange {
  currentPassword?: string;
  newPassword: string;
}

/** Step 1: checks the passwords and emails a code. `codeRequired` is false only in development with codes off. */
export async function requestPasswordChangeCode(input: PasswordChange): Promise<{ codeRequired: boolean; challengeId: string | null }> {
  return (await api.post<{ codeRequired: boolean; challengeId: string | null }>('/auth/password/code', input)).data;
}

/** Emails a new code; the old one stops working. Returns the new challenge id. */
export async function resendPasswordChangeCode(challengeId: string): Promise<string> {
  return (await api.post<{ challengeId: string }>('/auth/password/code/resend', { challengeId })).data.challengeId;
}

/** Step 2, with the emailed code. Signs out every other device; this one stays signed in. */
export async function changePassword(input: PasswordChange & { challengeId?: string; code?: string }): Promise<SessionUser> {
  return (await api.post<SessionUser>('/auth/password', input)).data;
}

export async function deactivateAccount(password?: string): Promise<void> {
  await api.post('/auth/deactivate', password ? { password } : {});
}
