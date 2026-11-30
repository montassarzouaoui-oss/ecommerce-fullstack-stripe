import type { Appearance } from '@stripe/stripe-js';

/** Makes Stripe's card fields (inside its iframe) match the shop's theme. */
export function stripeAppearance(): Appearance {
  const dark = window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;

  return {
    theme: dark ? 'night' : 'stripe',
    variables: {
      colorPrimary: dark ? '#62abf5' : '#0f6cbd',
      ...(dark && { colorBackground: '#20262e' }),
      borderRadius: '4px',
      fontFamily: '"Segoe UI", system-ui, sans-serif',
    },
  };
}
