import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as checkoutApi from '../src/api/checkout';
import { ApiError } from '../src/api/errors';
import * as ordersApi from '../src/api/orders';
import { installFakeCart } from './helpers/fakeCartApi';
import { behaviour, confirmPayment } from './helpers/fakeStripe';
import { DETAILS, makeOrder, makeProduct } from './helpers/fixtures';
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
  amount: 99800,
  currency: 'tnd' as const,
  charge: { amount: 2935, currency: 'eur' as const },
};

const payButton = () => screen.findByRole('button', { name: /Payer 99,800/ });

/** The button once Stripe's form reported it is ready. */
async function readyPayButton() {
  const button = await payButton();
  await waitFor(() => expect(button).toBeEnabled());
  return button;
}

const continueButton = () => screen.findByRole('button', { name: 'Continuer vers le paiement' });

/** Opens the checkout and passes the details step, pre-filled from an earlier visit. */
async function openPayment() {
  sessionStorage.setItem('checkoutDetails', JSON.stringify(DETAILS));
  renderApp('/checkout');
  await userEvent.click(await continueButton());
}

beforeEach(() => {
  jest.resetAllMocks();
  behaviour.formFailsToLoad = false;
  installFakeCart([keyboard], [[keyboard, 2]]);
  createPaymentIntent.mockResolvedValue(session);
});

describe('checkout page', () => {
  it('asks for a payment session and shows the form with the server amount', async () => {
    await openPayment();

    await readyPayButton();
    expect(createPaymentIntent).toHaveBeenCalledWith('cart-1', DETAILS);
    expect(screen.getByTestId('elements')).toHaveAttribute('data-secret', 'pi_1_secret');
    expect(screen.getByText(/2 × Clavier/)).toBeInTheDocument();
    // The shop shows dinars and says what the card is charged.
    expect(screen.getByText(/29,35\s€/)).toBeInTheDocument();
  });

  it('does not start a payment for an empty cart', () => {
    localStorage.clear();
    renderApp('/checkout');

    expect(screen.getByText('Votre panier est vide.')).toBeInTheDocument();
    expect(createPaymentIntent).not.toHaveBeenCalled();
  });

  it('can be paid on delivery instead, without a card form', async () => {
    const placeCashOrder = jest.mocked(checkoutApi.placeCashOrder);
    placeCashOrder.mockResolvedValue({ orderId: 'order-7', number: 'CMD-7K3F-9QXM' });
    jest
      .mocked(ordersApi.getOrder)
      .mockResolvedValue(makeOrder({ id: 'order-7', status: 'confirmed', paymentMethod: 'cod' }));
    await openPayment();

    await userEvent.click(screen.getByRole('radio', { name: /Paiement à la livraison/ }));
    expect(screen.queryByTestId('elements')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Confirmer la commande' }));

    expect(placeCashOrder).toHaveBeenCalledWith('cart-1', DETAILS);
    expect(await screen.findByText(/Vous paierez en espèces à la livraison/)).toBeInTheDocument();
  });

  it('shows why a cash order was refused', async () => {
    jest
      .mocked(checkoutApi.placeCashOrder)
      .mockRejectedValue(new ApiError('INSUFFICIENT_STOCK', 409));
    await openPayment();

    await userEvent.click(screen.getByRole('radio', { name: /Paiement à la livraison/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Confirmer la commande' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Stock insuffisant');
  });

  it('offers cards only for gift cards and subscriptions', async () => {
    const code = makeProduct({ category: 'digital' });
    installFakeCart([code], [[code, 1]]);
    await openPayment();

    expect(screen.getByRole('radio', { name: /Paiement à la livraison/ })).toBeDisabled();
    expect(screen.getByRole('radio', { name: /Carte bancaire/ })).toBeChecked();
  });

  it('shows an API error and retries', async () => {
    createPaymentIntent.mockRejectedValueOnce(new ApiError('PAYMENT_PROVIDER_ERROR', 502));
    await openPayment();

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
    await openPayment();

    expect(await screen.findByText('/order/order-9/confirmation')).toBeInTheDocument();
  });
});

describe('payment form', () => {
  async function pay() {
    await openPayment();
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
    await openPayment();

    expect(await screen.findByRole('alert')).toHaveTextContent('n’a pas pu être chargé');
    expect(await payButton()).toBeDisabled();
  });
});

describe('details step', () => {
  const field = (label: string) => screen.getByLabelText(label);

  it('asks for the details first, and sends what was typed', async () => {
    renderApp('/checkout');
    await continueButton();
    expect(createPaymentIntent).not.toHaveBeenCalled();
    expect(field('Pays')).toHaveValue('Tunisie');

    for (const [label, value] of [
      ['Nom complet', '  Amina Ben Ali '],
      ['Adresse e-mail', DETAILS.email],
      ['Téléphone', DETAILS.phone],
      ['Adresse', DETAILS.address],
      ['Ville', DETAILS.city],
      ['Code postal', DETAILS.postalCode],
    ]) {
      await userEvent.type(field(label), value);
    }
    await userEvent.click(await continueButton());

    expect(createPaymentIntent).toHaveBeenCalledWith('cart-1', DETAILS);
    expect(await screen.findByRole('heading', { name: 'Livraison' })).toBeInTheDocument();
  });

  it('does not continue while a field is missing', async () => {
    renderApp('/checkout');

    await userEvent.click(await continueButton());

    expect(field('Nom complet')).toBeInvalid();
    expect(createPaymentIntent).not.toHaveBeenCalled();
  });

  it('lets the customer come back and correct them', async () => {
    await openPayment();

    await userEvent.click(await screen.findByRole('button', { name: 'Modifier mes coordonnées' }));
    expect(field('Ville')).toHaveValue('Tunis');
    await userEvent.clear(field('Ville'));
    await userEvent.type(field('Ville'), 'Sfax');
    await userEvent.click(await continueButton());

    expect(createPaymentIntent).toHaveBeenLastCalledWith('cart-1', { ...DETAILS, city: 'Sfax' });
  });
});
