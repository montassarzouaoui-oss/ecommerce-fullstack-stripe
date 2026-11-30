import type { Order } from '../types';
import { client } from './client';

export async function getOrder(id: string): Promise<Order> {
  const { data } = await client.get<Order>(`/orders/${encodeURIComponent(id)}`);
  return data;
}
