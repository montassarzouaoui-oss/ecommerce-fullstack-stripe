import type { Order } from '../types';
import { client } from './client';

/** Orders of the signed-in user, or of a guest cart. */
export async function listOrders(cartId?: string): Promise<Order[]> {
  const { data } = await client.get<{ data: Order[] }>('/orders', { params: { cartId } });
  return data.data;
}

export async function getOrder(id: string): Promise<Order> {
  const { data } = await client.get<Order>(`/orders/${encodeURIComponent(id)}`);
  return data;
}
