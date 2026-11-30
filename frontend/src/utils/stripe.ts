import type { Stripe } from '@stripe/stripe-js';
// The "pure" entry loads Stripe's script only when loadStripe is called, not on import.
import { loadStripe } from '@stripe/stripe-js/pure';
// Imported through this path so that the Jest mapping applies.
import { env } from '../utils/env';

let stripePromise: Promise<Stripe | null> | undefined;

/** Loads Stripe.js once, the first time a payment form is needed. */
export function getStripePromise(): Promise<Stripe | null> {
  stripePromise ??= loadStripe(env.stripePublishableKey);
  return stripePromise;
}
