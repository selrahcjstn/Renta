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

/** Signs out every other device; this one stays signed in. */
export async function changePassword(input: { currentPassword?: string; newPassword: string }): Promise<SessionUser> {
  return (await api.post<SessionUser>('/auth/password', input)).data;
}

export async function deactivateAccount(password?: string): Promise<void> {
  await api.post('/auth/deactivate', password ? { password } : {});
}
