import type { Appearance } from '@stripe/stripe-js';

/** Makes Stripe's card fields (inside its iframe) match the shop's theme. */
export function stripeAppearance(): Appearance {
  const dark = window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;

  return {
    theme: dark ? 'night' : 'stripe',
    variables: {
      colorPrimary: dark ? '#5fd0e0' : '#007185',
      ...(dark && { colorBackground: '#1b1e1f' }),
      borderRadius: '6px',
      fontFamily: '"Segoe UI", system-ui, sans-serif',
    },
  };
}
