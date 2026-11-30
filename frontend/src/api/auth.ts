import type { AuthConfig, AuthSession, Cart, User } from '../types';
import { client } from './client';

export async function getAuthConfig(): Promise<AuthConfig> {
  const { data } = await client.get<AuthConfig>('/auth/config');
  return data;
}

export async function register(name: string, email: string, password: string) {
  const { data } = await client.post<AuthSession>('/auth/register', { name, email, password });
  return data;
}

export async function login(email: string, password: string) {
  const { data } = await client.post<AuthSession>('/auth/login', { email, password });
  return data;
}

/** Exchanges the ID token given by Google for a session of this shop. */
export async function loginWithGoogle(credential: string) {
  const { data } = await client.post<AuthSession>('/auth/google', { credential });
  return data;
}

export async function getMe(): Promise<User> {
  const { data } = await client.get<User>('/auth/me');
  return data;
}

/** Hands the guest cart and orders to the signed-in account. */
export async function mergeCart(cartId?: string): Promise<Cart | null> {
  const { data } = await client.post<{ cart: Cart | null }>('/cart/merge', { cartId });
  return data.cart;
}
