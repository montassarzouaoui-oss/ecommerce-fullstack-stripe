import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ApiError } from '../src/api/errors';
import * as productsApi from '../src/api/products';
import { installFakeCart, api as cartApi } from './helpers/fakeCartApi';
import { makePage, makeProduct } from './helpers/fixtures';
import { renderApp } from './helpers/renderApp';

jest.mock('../src/api/cart');
jest.mock('../src/api/products');

const listProducts = jest.mocked(productsApi.listProducts);
const getProduct = jest.mocked(productsApi.getProduct);

const keyboard = makeProduct();
const screen27 = makeProduct({ id: 'p2', name: 'Écran 27"', price: 269900, category: 'monitors' });
const soldOut = makeProduct({ id: 'p3', name: 'Tapis', stock: 0 });

const addButton = (name: string) => screen.getByRole('button', { name: new RegExp(`: ${name}`) });
const location = () => screen.getByTestId('location').textContent;

beforeEach(() => {
  jest.resetAllMocks();
  installFakeCart([keyboard, screen27, soldOut]);
  listProducts.mockResolvedValue(makePage([keyboard, screen27, soldOut]));
});

describe('product list', () => {
  it('shows a loading state, then the products with euro prices', async () => {
    renderApp('/');
    expect(screen.getByRole('status')).toHaveTextContent('Chargement des produits');

    expect(await screen.findByRole('link', { name: 'Clavier' })).toHaveAttribute(
      'href',
      '/products/p1',
    );
    expect(screen.getByText(/269,900\sDT/)).toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('shows an error and retries', async () => {
    listProducts.mockRejectedValueOnce(new ApiError('NETWORK_ERROR'));
    renderApp('/');

    expect(await screen.findByRole('alert')).toHaveTextContent('Impossible de joindre le serveur');
    await userEvent.click(screen.getByRole('button', { name: 'Réessayer' }));

    expect(await screen.findByRole('link', { name: 'Clavier' })).toBeInTheDocument();
  });

  it('shows an empty state with a way back to the whole catalog', async () => {
    listProducts.mockResolvedValueOnce(makePage([]));
    renderApp('/?search=zzz');

    await userEvent.click(await screen.findByRole('button', { name: 'Voir tout le catalogue' }));

    expect(location()).toBe('/?view=all');
    expect(await screen.findByRole('link', { name: 'Clavier' })).toBeInTheDocument();
  });

  it('disables the button of a product that is out of stock', async () => {
    renderApp('/');
    await screen.findByRole('link', { name: 'Tapis' });

    expect(addButton('Tapis')).toBeDisabled();
    expect(addButton('Tapis')).toHaveTextContent('Rupture de stock');
  });
});

describe('filters and pagination', () => {
  it('reads the filters from the URL', async () => {
    renderApp('/?category=monitors&search=ecran&page=2');

    await waitFor(() =>
      expect(listProducts).toHaveBeenCalledWith({
        category: 'monitors',
        search: 'ecran',
        page: 2,
      }),
    );
    expect(screen.getByRole('searchbox')).toHaveValue('ecran');
  });

  it('ignores invalid values in the URL', async () => {
    renderApp('/?category=furniture&page=abc');

    await waitFor(() =>
      expect(listProducts).toHaveBeenCalledWith({
        category: undefined,
        search: undefined,
        page: 1,
      }),
    );
  });

  it('searches on submit and filters by category', async () => {
    renderApp('/');
    const user = userEvent.setup();

    await user.type(screen.getByRole('searchbox'), '  clavier {Enter}');
    expect(location()).toBe('/?search=clavier');

    await user.click(screen.getByRole('button', { name: 'Périphériques' }));
    expect(screen.getByRole('button', { name: 'Périphériques' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(location()).toBe('/?search=clavier&category=peripherals');
  });

  it('changes page, and returns to page 1 when a filter changes', async () => {
    listProducts.mockResolvedValue(makePage([keyboard], 1, 3));
    renderApp('/');
    const user = userEvent.setup();

    await user.click(await screen.findByRole('button', { name: 'Suivant' }));
    expect(location()).toBe('/?page=2');

    await user.click(screen.getByRole('button', { name: 'Écrans' }));
    expect(location()).toBe('/?category=monitors');
  });
});

describe('adding to the cart', () => {
  const cartLink = (count: number) =>
    screen.findByRole('link', { name: `Panier, ${count} article(s)` });

  it('updates the counter in the header and confirms', async () => {
    renderApp('/');
    await screen.findByRole('link', { name: 'Clavier' });

    await userEvent.click(addButton('Clavier'));
    expect(await cartLink(1)).toBeInTheDocument();
    await userEvent.click(addButton('Clavier'));

    expect(await cartLink(2)).toBeInTheDocument();
    expect(screen.getByText('Clavier ajouté au panier.')).toBeInTheDocument();
  });

  it('shows why the API refused', async () => {
    cartApi.addCartItem.mockRejectedValue(new ApiError('INSUFFICIENT_STOCK', 409));
    renderApp('/');
    await screen.findByRole('link', { name: 'Clavier' });

    await userEvent.click(addButton('Clavier'));

    expect(await screen.findByText('Stock insuffisant pour ce produit.')).toBeInTheDocument();
    expect(await cartLink(0)).toBeInTheDocument();
  });

  it('stops at the available stock', async () => {
    const last = makeProduct({ stock: 1 });
    listProducts.mockResolvedValue(makePage([last]));
    installFakeCart([last]);
    renderApp('/');
    await screen.findByRole('link', { name: 'Clavier' });

    await userEvent.click(addButton('Clavier'));

    await waitFor(() => expect(addButton('Clavier')).toBeDisabled());
    expect(addButton('Clavier')).toHaveTextContent('Quantité maximale atteinte');
  });
});

describe('product page', () => {
  it('shows the details of one product', async () => {
    getProduct.mockResolvedValue(keyboard);
    renderApp('/products/p1');

    expect(await screen.findByRole('heading', { level: 1, name: 'Clavier' })).toBeInTheDocument();
    expect(screen.getByText('Un clavier mécanique.')).toBeInTheDocument();
    expect(screen.getByText('En stock : 5')).toBeInTheDocument();
    expect(getProduct).toHaveBeenCalledWith('p1');
  });

  it.each([404, 400])('says the product does not exist on a %i', async (status) => {
    getProduct.mockRejectedValue(new ApiError('NOT_FOUND', status));
    renderApp('/products/nope');

    expect(await screen.findByText('Ce produit n’existe pas.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Réessayer' })).not.toBeInTheDocument();
  });

  it('offers to retry after a server error', async () => {
    getProduct.mockRejectedValue(new ApiError('INTERNAL_ERROR', 500));
    renderApp('/products/p1');

    expect(await screen.findByRole('button', { name: 'Réessayer' })).toBeInTheDocument();
  });
});

describe('search from another page', () => {
  it('opens the catalog with the query', async () => {
    renderApp('/cart');

    await userEvent.type(screen.getByRole('searchbox'), 'souris{Enter}');

    expect(location()).toBe('/?search=souris');
  });
});
