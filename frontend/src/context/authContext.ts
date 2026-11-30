import { createContext } from 'react';
import type { AuthConfig, AuthSession, User } from '../types';

export interface AuthContextValue {
  /** 'loading' until we know which sign-in methods exist and who is signed in. */
  status: 'loading' | 'ready';
  config: AuthConfig;
  /** null for a guest. */
  user: User | null;
  /** Saves a session obtained from the API and takes over the guest cart. */
  signIn: (session: AuthSession) => Promise<void>;
  signOut: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
