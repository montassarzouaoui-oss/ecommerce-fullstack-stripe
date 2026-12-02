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

/** Orders the cart to be paid in cash on delivery. */
export async function placeCashOrder(
  cartId: string,
  customer: CustomerDetails,
): Promise<{ orderId: string; number: string }> {
  const { data } = await client.post<{ orderId: string; number: string }>(
    '/checkout/cash-on-delivery',
    { cartId, customer },
  );
  return data;
}
