import { paths } from '../../../shared/routing/paths';

/** Router state carried to the sign-in page, so the user lands back where they were. */
export interface FromState {
  from?: string;
}

/** Router state for a message on the sign-in page, such as after a password reset. */
export interface SignInNotice {
  notice?: string;
}

const AUTH_PAGES = [paths.signIn, paths.signUp, paths.forgotPassword, paths.resetPassword];

/** Where to go after signing in: the remembered in-app path, or home. Never an outside URL. */
export function redirectTarget(state: unknown): string {
  const from = (state as FromState | null)?.from;
  const inApp = typeof from === 'string' && from.startsWith('/') && !from.startsWith('//');
  if (inApp && !AUTH_PAGES.some((page) => from.startsWith(page))) return from;
  return paths.home;
}
