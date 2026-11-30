import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import * as authApi from '../api/auth';
import { useCart } from '../hooks/useCart';
import type { AuthConfig, AuthSession, User } from '../types';
import { forgetCartId, readCartId, saveCartId } from '../utils/cartStorage';
import {
  forgetVisitor,
  forgetToken,
  readToken,
  saveToken,
  SESSION_EXPIRED,
} from '../utils/session';
import { AuthContext, type AuthContextValue } from './authContext';

const DISABLED: AuthConfig = { enabled: false, googleClientId: null };

/** If accounts cannot be reached, the shop keeps working for guests. */
async function loadConfig(): Promise<AuthConfig> {
  try {
    return (await authApi.getAuthConfig()) ?? DISABLED;
  } catch {
    return DISABLED;
  }
}

async function loadUser(): Promise<User | null> {
  if (!readToken()) return null;
  try {
    return (await authApi.getMe()) ?? null;
  } catch {
    // A rejected token was already removed by the API client.
    return null;
  }
}

/** Makes the account's cart the current one, merging the guest cart into it. */
async function adoptAccountCart(): Promise<void> {
  try {
    const cart = await authApi.mergeCart(readCartId() ?? undefined);
    if (cart) saveCartId(cart.cartId);
    else forgetCartId();
  } catch {
    // The guest cart is kept; signing in still succeeds.
  }
}

/** Must be inside CartProvider: signing in and out changes the cart. */
export default function AuthProvider({ children }: { children: ReactNode }) {
  const { refresh } = useCart();
  const [state, setState] = useState<Pick<AuthContextValue, 'status' | 'config' | 'user'>>({
    status: 'loading',
    config: DISABLED,
    user: null,
  });

  useEffect(() => {
    let active = true;

    async function load() {
      const [config, user] = await Promise.all([loadConfig(), loadUser()]);
      // Signed in on this device before, but no cart saved here: fetch the account's.
      if (user && !readCartId()) {
        await adoptAccountCart();
        await refresh();
      }
      if (active) setState({ status: 'ready', config, user });
    }
    void load();

    return () => {
      active = false;
    };
  }, [refresh]);

  const signIn = useCallback(
    async (session: AuthSession) => {
      saveToken(session.token);
      await adoptAccountCart();
      await refresh();
      setState((previous) => ({ ...previous, user: session.user }));
    },
    [refresh],
  );

  const signOut = useCallback(() => {
    forgetToken();
    // The cart belongs to the account: the next visitor starts empty.
    forgetCartId();
    forgetVisitor();
    setState((previous) => ({ ...previous, user: null }));
    void refresh();
  }, [refresh]);

  useEffect(() => {
    window.addEventListener(SESSION_EXPIRED, signOut);
    return () => window.removeEventListener(SESSION_EXPIRED, signOut);
  }, [signOut]);

  const value = useMemo(() => ({ ...state, signIn, signOut }), [state, signIn, signOut]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
