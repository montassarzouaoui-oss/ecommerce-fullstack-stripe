import type { CustomerDetails, PaymentSession } from '../types';
import { client } from './client';

export async function createPaymentIntent(
  cartId: string,
  customer: CustomerDetails,
): Promise<PaymentSession> {
  const { data } = await client.post<PaymentSession>('/checkout/create-payment-intent', {
    cartId,
    customer,
  });
  return data;
}
