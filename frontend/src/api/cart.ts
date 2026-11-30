import type { Cart } from '../types';
import { client } from './client';

const cartUrl = (cartId: string) => `/cart/${encodeURIComponent(cartId)}`;
const itemUrl = (cartId: string, productId: string) =>
  `${cartUrl(cartId)}/items/${encodeURIComponent(productId)}`;

export async function createCart(): Promise<Cart> {
  const { data } = await client.post<Cart>('/cart');
  return data;
}

export async function getCart(cartId: string): Promise<Cart> {
  const { data } = await client.get<Cart>(cartUrl(cartId));
  return data;
}

export async function addCartItem(cartId: string, productId: string, quantity = 1): Promise<Cart> {
  const { data } = await client.post<Cart>(`${cartUrl(cartId)}/items`, { productId, quantity });
  return data;
}

export async function updateCartItem(
  cartId: string,
  productId: string,
  quantity: number,
): Promise<Cart> {
  const { data } = await client.patch<Cart>(itemUrl(cartId, productId), { quantity });
  return data;
}

export async function removeCartItem(cartId: string, productId: string): Promise<Cart> {
  const { data } = await client.delete<Cart>(itemUrl(cartId, productId));
  return data;
}

export async function clearCart(cartId: string): Promise<Cart> {
  const { data } = await client.delete<Cart>(cartUrl(cartId));
  return data;
}
