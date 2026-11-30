import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as checkoutApi from '../src/api/checkout';
import { ApiError } from '../src/api/errors';
import * as ordersApi from '../src/api/orders';
import { installFakeCart } from './helpers/fakeCartApi';
import { behaviour, confirmPayment } from './helpers/fakeStripe';
import { makeOrder, makeProduct } from './helpers/fixtures';
import { renderApp } from './helpers/renderApp';

jest.mock('../src/api/cart');
jest.mock('../src/api/checkout');
jest.mock('../src/api/orders');
jest.mock('@stripe/react-stripe-js', () => require('./helpers/fakeStripe').reactStripe);
jest.mock('@stripe/stripe-js/pure', () => ({ loadStripe: jest.fn(async () => ({})) }));

const createPaymentIntent = jest.mocked(checkoutApi.createPaymentIntent);
const keyboard = makeProduct();
const session = {
  clientSecret: 'pi_1_secret',
  orderId: 'order-1',
  amount: 9980,
  currency: 'eur' as const,
};

const payButton = () => screen.findByRole('button', { name: /Payer 99,80/ });

/** The button once Stripe's form reported it is ready. */
async function readyPayButton() {
  const button = await payButton();
  await waitFor(() => expect(button).toBeEnabled());
  return button;
}

beforeEach(() => {
  jest.resetAllMocks();
  behaviour.formFailsToLoad = false;
  installFakeCart([keyboard], [[keyboard, 2]]);
  createPaymentIntent.mockResolvedValue(session);
});

describe('checkout page', () => {
  it('asks for a payment session and shows the form with the server amount', async () => {
    renderApp('/checkout');

    await readyPayButton();
    expect(createPaymentIntent).toHaveBeenCalledWith('cart-1');
    expect(screen.getByTestId('elements')).toHaveAttribute('data-secret', 'pi_1_secret');
    expect(screen.getByText(/2 × Clavier/)).toBeInTheDocument();
  });

  it('does not start a payment for an empty cart', () => {
    localStorage.clear();
    renderApp('/checkout');

    expect(screen.getByText('Votre panier est vide.')).toBeInTheDocument();
    expect(createPaymentIntent).not.toHaveBeenCalled();
  });

  it('shows an API error and retries', async () => {
    createPaymentIntent.mockRejectedValueOnce(new ApiError('PAYMENT_PROVIDER_ERROR', 502));
    renderApp('/checkout');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Le service de paiement est indisponible',
    );
    expect(screen.getByRole('link', { name: 'Revenir au panier' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Réessayer' }));

    expect(await payButton()).toBeInTheDocument();
  });

  it('goes to the confirmation if this cart was already paid', async () => {
    createPaymentIntent.mockRejectedValue(
      new ApiError('PAYMENT_ALREADY_SUBMITTED', 409, { orderId: 'order-9' }),
    );
    jest.mocked(ordersApi.getOrder).mockResolvedValue(makeOrder({ id: 'order-9' }));
    renderApp('/checkout');

    expect(await screen.findByText('/order/order-9/confirmation')).toBeInTheDocument();
  });
});

describe('payment form', () => {
  async function pay() {
    renderApp('/checkout');
    await userEvent.click(await readyPayButton());
  }

  it('confirms the payment with a return address for this order', async () => {
    confirmPayment.mockReturnValue(new Promise(() => {}));

    await pay();

    expect(confirmPayment).toHaveBeenCalledWith({
      elements: {},
      confirmParams: { return_url: 'http://localhost/order/order-1/confirmation' },
    });
    expect(screen.getByRole('button', { name: 'Paiement en cours…' })).toBeDisabled();
  });

  it('shows the message of a declined card and allows another try', async () => {
    confirmPayment.mockResolvedValue({
      error: { type: 'card_error', message: 'Votre carte a été refusée.' },
    });

    await pay();

    expect(await screen.findByRole('alert')).toHaveTextContent('Votre carte a été refusée.');
    await readyPayButton();
  });

  it.each([
    ['a technical error', () => confirmPayment.mockResolvedValue({ error: { type: 'api_error' } })],
    ['a crash', () => confirmPayment.mockRejectedValue(new Error('boom'))],
  ])('shows a generic message for %s', async (_label, arrange) => {
    arrange();

    await pay();

    expect(await screen.findByRole('alert')).toHaveTextContent('Le paiement n’a pas abouti');
  });

  it('says so if the card form cannot load', async () => {
    behaviour.formFailsToLoad = true;
    renderApp('/checkout');

    expect(await screen.findByRole('alert')).toHaveTextContent('n’a pas pu être chargé');
    expect(await payButton()).toBeDisabled();
  });
});
