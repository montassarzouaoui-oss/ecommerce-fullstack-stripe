import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ApiError } from '../src/api/errors';
import * as ordersApi from '../src/api/orders';
import { installFakeCart } from './helpers/fakeCartApi';
import { makeOrder, makeProduct } from './helpers/fixtures';
import { renderApp } from './helpers/renderApp';

jest.mock('../src/api/cart');
jest.mock('../src/api/orders');

const listOrders = jest.mocked(ordersApi.listOrders);

beforeEach(() => {
  jest.resetAllMocks();
  const keyboard = makeProduct();
  installFakeCart([keyboard], [[keyboard, 1]]);
});

describe('orders page', () => {
  it('lists the orders with their status, amount and link', async () => {
    listOrders.mockResolvedValue([
      makeOrder({ id: 'o2', status: 'paid' }),
      makeOrder({ id: 'o1', status: 'failed' }),
    ]);

    renderApp('/orders');

    expect(await screen.findByText('Payée')).toBeInTheDocument();
    expect(screen.getByText('Paiement échoué')).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /Commande du/ })[0]).toHaveAttribute(
      'href',
      '/order/o2/confirmation',
    );
    expect(listOrders).toHaveBeenCalledWith('cart-1');
  });

  it('shows an empty state without asking the API when there is no cart', async () => {
    localStorage.clear();

    renderApp('/orders');

    expect(await screen.findByText('Aucune commande pour le moment.')).toBeInTheDocument();
    expect(listOrders).not.toHaveBeenCalled();
  });

  it('shows an error and retries', async () => {
    listOrders.mockRejectedValueOnce(new ApiError('NETWORK_ERROR')).mockResolvedValue([]);
    renderApp('/orders');

    await userEvent.click(await screen.findByRole('button', { name: 'Réessayer' }));

    expect(await screen.findByText('Aucune commande pour le moment.')).toBeInTheDocument();
  });
});
