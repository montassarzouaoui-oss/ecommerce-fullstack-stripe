// Stand-in for the "stripe" package: no network calls. Used with
//   jest.mock('stripe', () => require('./helpers/stripe-mock'));
const RealStripe = jest.requireActual('stripe');

const intents = new Map();
let counter = 0;

const paymentIntents = {
  create: jest.fn(),
  retrieve: jest.fn(),
  cancel: jest.fn(),
};

/** Restores the default behaviour: a tiny in-memory version of PaymentIntents. */
function reset() {
  intents.clear();
  Object.values(paymentIntents).forEach((fn) => fn.mockReset());

  paymentIntents.create.mockImplementation(async (params) => {
    counter += 1;
    const intent = {
      id: `pi_${counter}`,
      client_secret: `pi_${counter}_secret`,
      status: 'requires_payment_method',
      ...params,
    };
    intents.set(intent.id, intent);
    return intent;
  });
  paymentIntents.retrieve.mockImplementation(async (id) => intents.get(id));
  paymentIntents.cancel.mockImplementation(async (id) =>
    Object.assign(intents.get(id), { status: 'canceled' }),
  );
}

// Signature code is pure cryptography: the real implementation is kept.
const { webhooks } = new RealStripe('sk_test_dummy');

const StripeMock = jest.fn(() => ({ paymentIntents, webhooks }));

module.exports = Object.assign(StripeMock, { paymentIntents, webhooks, intents, reset });
