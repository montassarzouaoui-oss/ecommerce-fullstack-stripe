// The e-mail sent once an order is paid, through Brevo's web API (Render's free plan
// blocks the usual mail ports). Without BREVO_API_KEY and EMAIL_FROM nothing is sent.
const env = require('../config/env');
const Order = require('../models/order.model');
const { renderOrderEmail } = require('../utils/order-email');

const BREVO_URL = 'https://api.brevo.com/v3/smtp/email';
const TIMEOUT_MS = 8000;
// Anyone can order with a test card and type any address: this keeps the shop from
// being used to flood someone's mailbox.
const PER_ADDRESS_PER_DAY = 3;

const enabled = () => Boolean(env.brevoApiKey && env.emailFrom);

async function send(to, content) {
  const response = await fetch(BREVO_URL, {
    method: 'POST',
    headers: { 'api-key': env.brevoApiKey, 'content-type': 'application/json' },
    body: JSON.stringify({
      sender: { email: env.emailFrom, name: 'Boutique informatique' },
      to: [{ email: to }],
      ...content,
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`Brevo answered ${response.status}`);
}

/**
 * Sends the confirmation of a paid order, once. It never throws: the payment is
 * recorded whatever happens to the e-mail, and the codes stay on the order's page.
 */
async function sendOrderEmail(orderId) {
  if (!enabled()) return;

  try {
    // Claimed before sending, so that a repeated event cannot send it twice.
    const order = await Order.findOneAndUpdate(
      { _id: orderId, status: { $in: ['paid', 'confirmed'] }, emailedAt: { $exists: false } },
      { emailedAt: new Date() },
      { returnDocument: 'after' },
    ).lean();
    if (!order?.customer?.email) return;

    const recent = await Order.countDocuments({
      'customer.email': order.customer.email,
      emailedAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
    });
    if (recent > PER_ADDRESS_PER_DAY) return;

    await send(order.customer.email, renderOrderEmail(order, env.clientUrl));
  } catch (error) {
    // Neither the address nor the key is written to the log.
    process.stderr.write(`Order e-mail not sent for ${orderId}: ${error.message}\n`);
    await Order.updateOne({ _id: orderId }, { $unset: { emailedAt: 1 } }).catch(() => {});
  }
}

module.exports = { sendOrderEmail };
