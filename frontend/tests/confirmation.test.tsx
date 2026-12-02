// Time is simulated: each step moves the clock by one polling interval.
import { act, screen } from '@testing-library/react';
import { ApiError } from '../src/api/errors';
import * as ordersApi from '../src/api/orders';
import { MAX_ATTEMPTS, POLL_INTERVAL_MS } from '../src/hooks/useOrderPolling';
import type { OrderStatus } from '../src/types';
import { api as cartApi, installFakeCart } from './helpers/fakeCartApi';
import { makeOrder, makeProduct } from './helpers/fixtures';
import { renderApp } from './helpers/renderApp';

jest.mock('../src/api/cart');
jest.mock('../src/api/orders');

const getOrder = jest.mocked(ordersApi.getOrder);
const answer = (status: OrderStatus) => makeOrder({ status });

const wait = (milliseconds: number) => act(() => jest.advanceTimersByTimeAsync(milliseconds));
const nextPoll = () => wait(POLL_INTERVAL_MS);

async function open(query = '') {
  renderApp(`/order/order-1/confirmation${query}`);
  await wait(0);
}

const waiting = () => screen.queryByText('Paiement en cours de confirmation…');
const success = () => screen.queryByText(/Paiement confirmé/);

beforeEach(() => {
  jest.useFakeTimers();
  jest.resetAllMocks();
  const keyboard = makeProduct();
  installFakeCart([keyboard], [[keyboard, 2]]);
});

afterEach(() => jest.useRealTimers());

describe('confirmation page', () => {
  it('polls until the order is paid, then refreshes the cart and stops', async () => {
    getOrder.mockResolvedValueOnce(answer('pending')).mockResolvedValue(answer('paid'));

    await open();
    expect(waiting()).toBeInTheDocument();
    expect(screen.getByText('En attente')).toBeInTheDocument();
    expect(cartApi.getCart).toHaveBeenCalledTimes(1);

    await nextPoll();
    expect(success()).toBeInTheDocument();
    expect(waiting()).not.toBeInTheDocument();
    expect(screen.getByRole('cell', { name: 'Clavier' })).toBeInTheDocument();
    expect(cartApi.getCart).toHaveBeenCalledTimes(2);

    await wait(10 * POLL_INTERVAL_MS);
    expect(getOrder).toHaveBeenCalledTimes(2);
  });

  it('shows a failed payment with a way to retry', async () => {
    getOrder.mockResolvedValue(answer('failed'));

    await open();

    expect(screen.getByRole('alert')).toHaveTextContent('Le paiement a échoué');
    expect(screen.getByRole('link', { name: 'Réessayer le paiement' })).toBeInTheDocument();
    await nextPoll();
    expect(getOrder).toHaveBeenCalledTimes(1);
  });

  it('keeps waiting on an old failure when Stripe reported success', async () => {
    getOrder.mockResolvedValueOnce(answer('failed')).mockResolvedValue(answer('paid'));

    await open('?redirect_status=succeeded');
    expect(waiting()).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    await nextPoll();
    expect(success()).toBeInTheDocument();
  });

  it('never trusts the redirect parameter to declare success', async () => {
    getOrder.mockResolvedValue(answer('pending'));

    await open('?redirect_status=succeeded');

    expect(success()).not.toBeInTheDocument();
    expect(waiting()).toBeInTheDocument();
  });

  it('shows a cancelled order', async () => {
    getOrder.mockResolvedValue(answer('cancelled'));

    await open();

    expect(screen.getByText('Cette commande a été annulée.')).toBeInTheDocument();
  });

  it('gives up after the maximum attempts and can check again', async () => {
    getOrder.mockResolvedValue(answer('pending'));

    await open();
    await wait(MAX_ATTEMPTS * POLL_INTERVAL_MS);

    expect(getOrder).toHaveBeenCalledTimes(MAX_ATTEMPTS);
    expect(screen.getByText(/prend plus de temps que prévu/)).toBeInTheDocument();
    expect(waiting()).not.toBeInTheDocument();

    getOrder.mockResolvedValue(answer('paid'));
    await act(async () => screen.getByRole('button', { name: 'Vérifier à nouveau' }).click());
    await wait(0);
    expect(success()).toBeInTheDocument();
  });

  it('survives a passing network error', async () => {
    getOrder.mockRejectedValueOnce(new ApiError('NETWORK_ERROR'));
    getOrder.mockResolvedValue(answer('paid'));

    await open();
    expect(waiting()).toBeInTheDocument();
    await nextPoll();

    expect(success()).toBeInTheDocument();
  });

  it('reports the error if it persists', async () => {
    getOrder.mockRejectedValue(new ApiError('NETWORK_ERROR'));

    await open();
    await wait(MAX_ATTEMPTS * POLL_INTERVAL_MS);

    expect(screen.getByText(/Impossible de joindre le serveur/)).toBeInTheDocument();
  });

  it('stops at once for an unknown order', async () => {
    getOrder.mockRejectedValue(new ApiError('NOT_FOUND', 404));

    await open();
    await wait(5 * POLL_INTERVAL_MS);

    expect(screen.getByText('Cette commande n’existe pas.')).toBeInTheDocument();
    expect(getOrder).toHaveBeenCalledTimes(1);
  });
});

describe('order number', () => {
  const numbered = makeOrder({ status: 'paid', number: 'CMD-7K3F-9QXM' });

  it('is given after the checkout, with how to use it', async () => {
    getOrder.mockResolvedValue(numbered);

    await open();

    const box = screen.getByRole('region', { name: 'Numéro de commande' });
    expect(box).toHaveTextContent('CMD-7K3F-9QXM');
    expect(box).toHaveTextContent('Pour suivre l’état de votre commande, utilisez ce numéro');
    expect(screen.getByRole('link', { name: 'Suivre ma commande' })).toHaveAttribute(
      'href',
      '/orders',
    );
  });

  it('is not offered for a cancelled order', async () => {
    getOrder.mockResolvedValue({ ...numbered, status: 'cancelled' });

    await open();

    expect(screen.queryByRole('region', { name: 'Numéro de commande' })).not.toBeInTheDocument();
  });
});

describe('digital codes', () => {
  it('shows the codes of a paid order, saying they are worth nothing', async () => {
    getOrder.mockResolvedValue({
      ...makeOrder({ status: 'paid' }),
      codes: [{ name: 'Carte cadeau Steam', code: 'DEMO-AAAA-BBBB-CCCC' }],
    });

    await open();

    const codes = screen.getByRole('region', { name: 'Vos codes' });
    expect(codes).toHaveTextContent('DEMO-AAAA-BBBB-CCCC');
    expect(codes).toHaveTextContent('ne sont pas valables');
  });
});
