// The only module that reads import.meta.env: tests replace it (Jest cannot parse import.meta).

function required(name: string, value: string | undefined): string {
  if (!value) {
    throw new Error(`${name} is missing (see frontend/.env.example)`);
  }
  return value;
}

function testKey(name: string, value: string | undefined): string {
  const key = required(name, value);
  if (!key.startsWith('pk_test_')) {
    throw new Error(`${name} must be a Stripe test publishable key`);
  }
  return key;
}

export const env = {
  apiUrl: required('VITE_API_URL', import.meta.env.VITE_API_URL),
  stripePublishableKey: testKey(
    'VITE_STRIPE_PUBLISHABLE_KEY',
    import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY,
  ),
};
