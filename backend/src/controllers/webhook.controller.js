const env = require('../config/env');
const { getStripe } = require('../config/stripe');
const webhookService = require('../services/webhook.service');
const { ApiError } = require('../utils/api-error');

/** Proves the request comes from Stripe and that the body was not modified. */
function verifyEvent(req) {
  try {
    return getStripe().webhooks.constructEvent(
      req.body,
      req.headers['stripe-signature'],
      env.stripeWebhookSecret,
    );
  } catch {
    throw new ApiError(400, 'INVALID_SIGNATURE', 'Webhook signature verification failed');
  }
}

async function stripe(req, res) {
  // An error here returns 500, and Stripe delivers the event again later.
  await webhookService.handleEvent(verifyEvent(req));
  res.json({ received: true });
}

module.exports = { stripe };
