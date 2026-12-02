import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as authApi from '../src/api/auth';
import { ApiError } from '../src/api/errors';
import * as ordersApi from '../src/api/orders';
import { saveToken } from '../src/utils/session';
import { installFakeCart } from './helpers/fakeCartApi';
import { makeOrder, makeProduct } from './helpers/fixtures';
import { renderApp } from './helpers/renderApp';

jest.mock('../src/api/cart');
jest.mock('../src/api/orders');

const listOrders = jest.mocked(ordersApi.listOrders);
const trackOrder = jest.mocked(ordersApi.trackOrder);
const getOrder = jest.mocked(ordersApi.getOrder);
const auth = jest.mocked(authApi);

const shipped = makeOrder({
  number: 'CMD-7K3F-9QXM',
  status: 'paid',
  delivery: 'shipped',
  paidAt: '2026-01-01T10:00:00.000Z',
});
const field = () => screen.findByLabelText('Numéro de commande');
const search = () => userEvent.click(screen.getByRole('button', { name: 'Voir l’état' }));

beforeEach(() => {
  jest.resetAllMocks();
  const keyboard = makeProduct();
  installFakeCart([keyboard], [[keyboard, 1]]);
  auth.getAuthConfig.mockResolvedValue({ enabled: true, googleClientId: null });
  auth.mergeCart.mockResolvedValue(null);
});

describe('following an order as a guest', () => {
  beforeEach(() => trackOrder.mockResolvedValue(shipped));

  it('asks for the number instead of listing anything', async () => {
    renderApp('/orders');

    expect(await field()).toHaveValue('');
    expect(listOrders).not.toHaveBeenCalled();
    expect(trackOrder).not.toHaveBeenCalled();
  });

  it('shows the state and the steps reached', async () => {
    renderApp('/orders');

    await userEvent.type(await field(), 'cmd-7k3f-9qxm');
    await search();

    expect(trackOrder).toHaveBeenCalledWith('CMD-7K3F-9QXM');
    const result = await screen.findByRole('region', { name: 'Commande CMD-7K3F-9QXM' });
    const current = within(result)
      .getAllByRole('listitem')
      .find((item) => item.getAttribute('aria-current') === 'step');
    expect(current).toHaveTextContent('Expédiée');
    expect(result).toHaveTextContent('Livrée');
    expect(result).toHaveTextContent('À venir');
  });

  it('says when no order has this number', async () => {
    trackOrder.mockRejectedValue(new ApiError('NOT_FOUND', 404));
    renderApp('/orders');

    await userEvent.type(await field(), 'CMD-2222-3333');
    await search();

    expect(await screen.findByRole('alert')).toHaveTextContent('Aucune commande avec ce numéro');
  });

  it('asks for a number before searching', async () => {
    renderApp('/orders');
    await field();

    await search();

    expect(screen.getByRole('alert')).toHaveTextContent('Saisissez votre numéro');
    expect(trackOrder).not.toHaveBeenCalled();
  });

  it.each([
    ['failed', 'Paiement échoué'],
    ['cancelled', 'Commande annulée'],
  ] as const)('ends the steps of a %s order there', async (status, label) => {
    trackOrder.mockResolvedValue({ ...shipped, status, delivery: undefined });
    renderApp('/orders');

    await userEvent.type(await field(), 'CMD-7K3F-9QXM');
    await search();

    const steps = await screen.findByRole('list', { name: 'Suivi de la commande' });
    expect(within(steps).getAllByRole('listitem')).toHaveLength(2);
    expect(steps).toHaveTextContent(label);
  });
});

describe('orders of an account', () => {
  beforeEach(() => {
    saveToken('token');
    auth.getMe.mockResolvedValue({
      id: 'u1',
      name: 'Amina',
      email: 'amina@example.com',
      role: 'customer',
    });
  });

  it('lists them with their number, state and link', async () => {
    listOrders.mockResolvedValue([
      { ...shipped, id: 'o2' },
      makeOrder({ id: 'o1', status: 'failed' }),
    ]);

    renderApp('/orders');

    expect(await screen.findByText('Expédiée')).toBeInTheDocument();
    expect(screen.getByText('Paiement échoué')).toBeInTheDocument();
    expect(screen.getByText(/CMD-7K3F-9QXM/)).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /Commande du/ })[0]).toHaveAttribute(
      'href',
      '/orders/o2',
    );
    // The list only: no search form beside it.
    expect(screen.queryByLabelText('Numéro de commande')).not.toBeInTheDocument();
  });

  it('opens an order on its own page, with its steps and codes', async () => {
    listOrders.mockResolvedValue([{ ...shipped, id: 'o2' }]);
    getOrder.mockResolvedValue({
      ...shipped,
      id: 'o2',
      codes: [{ name: 'Carte cadeau', code: 'DEMO-AAAA-BBBB-CCCC' }],
    });
    renderApp('/orders');

    await userEvent.click(await screen.findByRole('link', { name: /Commande du/ }));

    const state = await screen.findByRole('region', { name: 'État de la commande' });
    expect(state).toHaveTextContent('CMD-7K3F-9QXM');
    expect(within(state).getByRole('list', { name: 'Suivi de la commande' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Vos codes' })).toHaveTextContent('DEMO-AAAA');
    expect(getOrder).toHaveBeenCalledWith('o2', 'cart-1');
    expect(screen.queryByRole('list', { name: 'Mes commandes' })).not.toBeInTheDocument();

    await userEvent.click(within(state).getByRole('button', { name: 'Actualiser' }));
    expect(getOrder).toHaveBeenCalledTimes(2);
  });

  it('skips the parcel steps of a code order', async () => {
    getOrder.mockResolvedValue({
      ...shipped,
      delivery: 'delivered',
      deliveredAt: '2026-01-01T10:00:00.000Z',
    });
    renderApp('/orders/o2');

    const steps = await screen.findByRole('list', { name: 'Suivi de la commande' });

    expect(within(steps).getAllByRole('listitem')).toHaveLength(3);
    expect(steps).not.toHaveTextContent('Expédiée');
  });

  it('says when the order does not exist', async () => {
    getOrder.mockRejectedValue(new ApiError('NOT_FOUND', 404));
    renderApp('/orders/nope');

    expect(await screen.findByText('Cette commande n’existe pas.')).toBeInTheDocument();
  });

  it('shows the codes of paid gift cards in the history, ready to copy', async () => {
    const user = userEvent.setup();
    listOrders.mockResolvedValue([
      { ...shipped, id: 'o3', codes: [{ name: 'Carte cadeau', code: 'DEMO-AAAA-BBBB-CCCC' }] },
    ]);
    renderApp('/orders');

    const codes = await screen.findByRole('list', { name: 'Codes' });
    expect(codes).toHaveTextContent('DEMO-AAAA-BBBB-CCCC');

    await user.click(screen.getByRole('button', { name: 'Copier le code DEMO-AAAA-BBBB-CCCC' }));

    expect(await navigator.clipboard.readText()).toBe('DEMO-AAAA-BBBB-CCCC');
    expect(await screen.findByText('Code copié.')).toBeInTheDocument();
    // Copying stays on the history: it does not open the order.
    expect(screen.getByTestId('location')).toHaveProperty('textContent', '/orders');
  });

  it('shows an error and retries', async () => {
    listOrders.mockRejectedValueOnce(new ApiError('NETWORK_ERROR')).mockResolvedValue([]);
    renderApp('/orders');

    await userEvent.click(await screen.findByRole('button', { name: 'Réessayer' }));

    expect(await screen.findByText('Aucune commande pour le moment.')).toBeInTheDocument();
  });
});

describe('cash on delivery order', () => {
  it('follows its own steps, paid at the last one', async () => {
    getOrder.mockResolvedValue(
      makeOrder({ status: 'confirmed', paymentMethod: 'cod', delivery: 'shipped' }),
    );
    renderApp('/orders/o2');

    const steps = await screen.findByRole('list', { name: 'Suivi de la commande' });

    expect(steps).toHaveTextContent('Confirmée');
    expect(steps).toHaveTextContent('Livrée et payée');
    expect(steps).not.toHaveTextContent('Paiement confirmé');
    expect(screen.getByText('en espèces à la livraison', { exact: false })).toBeInTheDocument();
  });
});
