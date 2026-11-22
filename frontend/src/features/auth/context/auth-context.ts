import { createContext } from 'react';
import type { SessionUser } from '../../../shared/api/types';

export type AuthState =
  | { status: 'restoring' }
  /** `signedOutFrom`: the page the user signed out on; it sends them home instead of to sign-in. */
  | { status: 'unauthenticated'; signedOutFrom?: string }
  | { status: 'authenticated'; user: SessionUser };

export type AuthContextValue = AuthState & {
  login: (email: string, password: string) => Promise<void>;
  register: (input: { fullName: string; email: string; password: string }) => Promise<void>;
  loginWithGoogle: (credential: string) => Promise<void>;
  /** Ends the session. Pass the current path when signing out from a page that needs sign-in. */
  logout: (fromPath?: string) => Promise<void>;
  /** Replaces the signed-in user after a profile change. */
  setUser: (user: SessionUser) => void;
};

export const AuthContext = createContext<AuthContextValue | null>(null);
