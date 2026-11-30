import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from '../src/App';
import * as cartApi from '../src/api/cart';
import { ApiError } from '../src/api/errors';
import type { Cart } from '../src/types';

jest.mock('../src/api/cart');
const getCart = jest.mocked(cartApi.getCart);

const renderAt = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );

describe('routes', () => {
  it.each([
    ['/', 'Catalogue'],
    ['/products/abc', 'Fiche produit'],
    ['/cart', 'Panier'],
    ['/checkout', 'Paiement'],
    ['/order/abc/confirmation', 'Confirmation de commande'],
    ['/nowhere', 'Page introuvable'],
  ])('shows the page for %s', (path, title) => {
    renderAt(path);

    expect(screen.getByRole('heading', { level: 1, name: title })).toBeInTheDocument();
  });
});

describe('header cart count', () => {
  const cartLink = (count: number) =>
    screen.findByRole('link', { name: `Panier, ${count} article(s)` });

  it('shows 0 without asking the API when there is no cart', async () => {
    renderAt('/');

    expect(await cartLink(0)).toBeInTheDocument();
    expect(getCart).not.toHaveBeenCalled();
  });

  it('shows the number of units of the saved cart', async () => {
    localStorage.setItem('cartId', 'cart-1');
    getCart.mockResolvedValue({ itemCount: 3 } as Cart);

    renderAt('/');

    expect(await cartLink(3)).toBeInTheDocument();
    expect(getCart).toHaveBeenCalledWith('cart-1');
  });

  it('forgets a cart that no longer exists', async () => {
    localStorage.setItem('cartId', 'expired');
    getCart.mockRejectedValue(new ApiError('NOT_FOUND', 404));

    renderAt('/');

    await screen.findByRole('link', { name: 'Panier, 0 article(s)' });
    expect(localStorage.getItem('cartId')).toBeNull();
  });
});
