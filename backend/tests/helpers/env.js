// Fixed test values, set before the app loads: tests never depend on backend/.env
// (dotenv does not override variables that already exist).
Object.assign(process.env, {
  NODE_ENV: 'test',
  PORT: '5000',
  CLIENT_URL: 'http://localhost:5173',
  MONGODB_URI: '',
  STRIPE_SECRET_KEY: 'sk_test_dummy',
  STRIPE_WEBHOOK_SECRET: 'whsec_test_dummy',
  JWT_SECRET: 'test-only-secret-of-at-least-32-characters',
  GOOGLE_CLIENT_ID: 'test-client-id.apps.googleusercontent.com',
});
