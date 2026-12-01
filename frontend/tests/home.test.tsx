import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ApiError } from '../src/api/errors';
import * as homeApi from '../src/api/home';
import * as productsApi from '../src/api/products';
import { installFakeCart } from './helpers/fakeCartApi';
import { makePage, makeProduct } from './helpers/fixtures';
import { renderApp } from './helpers/renderApp';

jest.mock('../src/api/cart');
jest.mock('../src/api/products');

const listTrending = jest.mocked(homeApi.listTrending);
const listPacks = jest.mocked(homeApi.listPacks);

const hit = makeProduct({ id: 't1', name: 'Écran vedette' });
const pack = makeProduct({
  id: 'k1',
  name: 'Pack Gamer',
  category: 'packs',
  price: 88000,
  oldPrice: 100000,
});

beforeEach(() => {
  jest.resetAllMocks();
  installFakeCart([hit, pack]);
  jest.mocked(productsApi.listProducts).mockResolvedValue(makePage([]));
  jest.mocked(productsApi.getFacets).mockResolvedValue({ brands: [], specs: [] });
  listTrending.mockResolvedValue(makePage([hit]));
  listPacks.mockResolvedValue(makePage([pack]));
});

const region = (name: string) => screen.findByRole('region', { name });

describe('home page', () => {
  it('shows the trending products and the packs', async () => {
    renderApp('/');

    const trending = await region('Tendances');
    const packs = await region('Packs');

    expect(within(trending).getByRole('link', { name: 'Écran vedette' })).toBeInTheDocument();
    expect(within(packs).getByRole('link', { name: 'Pack Gamer' })).toBeInTheDocument();
    expect(within(packs).getByText('−12 %')).toBeInTheDocument();
  });

  it('is reached from the first entry of the category bar', async () => {
    renderApp('/cart');
    const bar = screen.getByRole('navigation', { name: 'Rayons' });

    await userEvent.click(within(bar).getByRole('link', { name: 'Accueil' }));

    expect(await region('Tendances')).toBeInTheDocument();
    expect(screen.getByTestId('location')).toHaveTextContent(/^\/$/);
  });

  it('scrolls a row with its arrows', async () => {
    const scrollBy = jest.fn();
    Element.prototype.scrollBy = scrollBy;
    renderApp('/');
    const trending = await region('Tendances');

    await userEvent.click(within(trending).getByRole('button', { name: /suivants/ }));
    await userEvent.click(within(trending).getByRole('button', { name: /précédents/ }));

    expect(scrollBy).toHaveBeenCalledTimes(2);
  });

  it('leaves out a row that cannot be loaded or is empty', async () => {
    listTrending.mockRejectedValue(new ApiError('NETWORK_ERROR'));
    listPacks.mockResolvedValue(makePage([]));
    renderApp('/');

    expect(await screen.findByText('Aucun produit trouvé.')).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Tendances' })).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Packs' })).not.toBeInTheDocument();
  });

  it('gives way to the results once a filter is chosen', () => {
    renderApp('/?category=monitors');

    expect(listTrending).not.toHaveBeenCalled();
    expect(listPacks).not.toHaveBeenCalled();
  });
});
