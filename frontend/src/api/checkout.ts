import type { PaymentSession } from '../types';
import { client } from './client';

export async function createPaymentIntent(cartId: string): Promise<PaymentSession> {
  const { data } = await client.post<PaymentSession>('/checkout/create-payment-intent', {
    cartId,
  });
  return data;
}
