const app = require('./app');
const { connectDatabase } = require('./config/db');
const env = require('./config/env');

/** Fails at startup, with a clear message, rather than on the first payment. */
function assertConfigured() {
  const problems = [
    !env.mongodbUri && 'MONGODB_URI is missing',
    !/^(sk|rk)_test_/.test(env.stripeSecretKey ?? '') &&
      'STRIPE_SECRET_KEY must be a Stripe test secret key',
    !env.stripeWebhookSecret?.startsWith('whsec_') &&
      'STRIPE_WEBHOOK_SECRET is missing (locally: run scripts/set-webhook-secret.ps1)',
  ].filter(Boolean);

  if (problems.length > 0) {
    throw new Error(`${problems.join('; ')} (see backend/.env.example)`);
  }
}

async function start() {
  assertConfigured();
  await connectDatabase(env.mongodbUri);

  app.listen(env.port, (error) => {
    if (error) throw error;
    process.stdout.write(`API listening on http://localhost:${env.port}\n`);
  });
}

start().catch((error) => {
  process.stderr.write(`Startup failed: ${error.message}\n`);
  process.exit(1);
});
