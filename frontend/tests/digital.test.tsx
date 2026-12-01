import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as productsApi from '../src/api/products';
import { installFakeCart } from './helpers/fakeCartApi';
import { makePage, makeProduct } from './helpers/fixtures';
import { renderApp } from './helpers/renderApp';

jest.mock('../src/api/cart');
jest.mock('../src/api/products');

const listProducts = jest.mocked(productsApi.listProducts);

const offer = (id: string, name: string, brand: string, kind: string, universe: string) =>
  makeProduct({
    id,
    name,
    brand,
    category: 'digital',
    specs: [
      { name: 'Offre', value: kind },
      { name: 'Univers', value: universe },
    ],
  });

const steam = offer('d1', 'Carte cadeau Steam 10 $', 'Steam', 'Carte cadeau', 'Jeux vidéo');
const spotify = offer('d2', 'Spotify Premium', 'Spotify', 'Abonnement', 'Vidéo et musique');

const productLink = (name: string) => screen.queryByRole('link', { name });
const location = () => screen.getByTestId('location').textContent;

beforeEach(() => {
  jest.resetAllMocks();
  installFakeCart([steam, spotify]);
  listProducts.mockResolvedValue(makePage([steam, spotify]));
  jest.mocked(productsApi.getFacets).mockResolvedValue({ brands: [], specs: [] });
});

describe('gift cards and subscriptions', () => {
  it('lists them by universe, with a demonstration notice', async () => {
    renderApp('/digital');

    const games = await screen.findByRole('region', { name: 'Jeux vidéo' });

    expect(within(games).getByRole('link', { name: steam.name })).toBeInTheDocument();
    expect(screen.getByText(/aucun code n’est délivré/)).toBeInTheDocument();
    expect(listProducts).toHaveBeenCalledWith({ category: 'digital', limit: 100 });
  });

  it('filters by kind of offer and by service', async () => {
    renderApp('/digital');
    await screen.findByRole('link', { name: steam.name });

    await userEvent.click(screen.getByRole('button', { name: 'Abonnements' }));
    expect(productLink(steam.name)).not.toBeInTheDocument();
    expect(productLink(spotify.name)).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Steam' }));
    expect(screen.getByRole('status')).toHaveTextContent('Aucune offre');
    expect(location()).toBe('/digital?offer=Abonnement&service=Steam');
  });

  it('is where the category leads', async () => {
    renderApp('/?category=digital');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Cartes cadeaux et abonnements' }),
    ).toBeInTheDocument();
    expect(location()).toBe('/digital');
  });
});
