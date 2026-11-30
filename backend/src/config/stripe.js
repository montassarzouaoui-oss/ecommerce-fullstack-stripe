const Stripe = require('stripe');
const env = require('./env');

let client;

/** One shared Stripe client, created on first use. */
function getStripe() {
  client ??= new Stripe(env.stripeSecretKey);
  return client;
}

module.exports = { getStripe };
