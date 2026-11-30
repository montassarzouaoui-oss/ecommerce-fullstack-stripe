import type { Appearance } from '@stripe/stripe-js';

/** Makes Stripe's card fields (inside its iframe) match the shop's theme. */
export function stripeAppearance(): Appearance {
  const dark = window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;

  return {
    theme: dark ? 'night' : 'stripe',
    variables: {
      colorPrimary: dark ? '#7f85f5' : '#5b5fc7',
      ...(dark && { colorBackground: '#292929' }),
      borderRadius: '4px',
      fontFamily: '"Segoe UI", system-ui, sans-serif',
    },
  };
}
