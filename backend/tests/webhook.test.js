// Signature checks: signed locally with the real Stripe library, no network or database.
process.env.STRIPE_SECRET_KEY = 'sk_test_dummy';
process.env.STRIPE_WEBHOOK_SECRET = 'whsec_test_dummy';

const request = require('supertest');
const app = require('../src/app');
const { getStripe } = require('../src/config/stripe');

const payload = JSON.stringify({ id: 'evt_1', type: 'customer.created', data: { object: {} } });
const sign = (secret) => getStripe().webhooks.generateTestHeaderString({ payload, secret });
const deliver = (signature, body = payload) =>
  request(app)
    .post('/api/webhooks/stripe')
    .set('Content-Type', 'application/json')
    .set('Stripe-Signature', signature)
    .send(body);

describe('POST /api/webhooks/stripe', () => {
  it('acknowledges a correctly signed event it does not handle', async () => {
    const response = await deliver(sign('whsec_test_dummy'));

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ received: true });
  });

  it.each([
    ['signed with another secret', () => deliver(sign('whsec_wrong'))],
    ['with a modified body', () => deliver(sign('whsec_test_dummy'), payload.replace('1', '2'))],
    ['without a signature', () => request(app).post('/api/webhooks/stripe').send({ id: 'evt' })],
  ])('rejects a request %s', async (_label, send) => {
    const response = await send();

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('INVALID_SIGNATURE');
  });
});
