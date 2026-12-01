import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ApiError } from '../src/api/errors';
import { api, installFakeCart } from './helpers/fakeCartApi';
import { makeProduct } from './helpers/fixtures';
import { renderApp } from './helpers/renderApp';

jest.mock('../src/api/cart');

const keyboard = makeProduct({ stock: 3 });
const mouse = makeProduct({ id: 'p2', name: 'Souris', price: 20000 });

const button = (name: string) => screen.getByRole('button', { name });
const increase = () => button('Augmenter la quantité de Clavier');
const decrease = () => button('Diminuer la quantité de Clavier');
const total = (text: RegExp) => screen.findByText((_, element) => matches(element, text));
const matches = (element: Element | null, text: RegExp) =>
  element?.tagName === 'P' && text.test(element.textContent ?? '');

async function renderCartPage(lines: [typeof keyboard, number][] | null) {
  installFakeCart([keyboard, mouse], lines);
  renderApp('/cart');
}

beforeEach(() => jest.resetAllMocks());

describe('cart page', () => {
  it('shows an empty state when there is no cart', async () => {
    await renderCartPage(null);

    expect(screen.getByText('Votre panier est vide.')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Passer au paiement' })).not.toBeInTheDocument();
  });

  it('lists the lines with the total and a checkout link', async () => {
    await renderCartPage([
      [keyboard, 2],
      [mouse, 1],
    ]);

    expect(await total(/Total \(3 article\(s\)\) : 119,800\sDT/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Passer au paiement' })).toHaveAttribute(
      'href',
      '/checkout',
    );
  });

  it('changes quantities within the limits', async () => {
    await renderCartPage([[keyboard, 2]]);
    await total(/99,800\sDT/);

    await userEvent.click(increase());
    expect(await total(/149,700\sDT/)).toBeInTheDocument();
    expect(increase()).toBeDisabled(); // stock of 3 reached

    await userEvent.click(decrease());
    await userEvent.click(decrease());
    expect(await total(/49,900\sDT/)).toBeInTheDocument();
    expect(decrease()).toBeDisabled();
    expect(api.updateCartItem).toHaveBeenLastCalledWith('cart-1', 'p1', 1);
  });

  it('removes a line', async () => {
    await renderCartPage([
      [keyboard, 1],
      [mouse, 1],
    ]);
    await total(/69,900\sDT/);

    await userEvent.click(button('Retirer Souris du panier'));

    expect(await total(/49,900\sDT/)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Souris' })).not.toBeInTheDocument();
  });

  it('empties the cart', async () => {
    await renderCartPage([[keyboard, 1]]);
    await total(/49,900\sDT/);

    await userEvent.click(button('Vider le panier'));

    expect(await screen.findByText('Votre panier est vide.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Panier, 0 article(s)' })).toBeInTheDocument();
  });

  it('shows why a change was refused', async () => {
    await renderCartPage([[keyboard, 1]]);
    await total(/49,900\sDT/);
    api.updateCartItem.mockRejectedValue(new ApiError('INSUFFICIENT_STOCK', 409));

    await userEvent.click(increase());

    expect(await screen.findByRole('alert')).toHaveTextContent('Stock insuffisant');
  });

  it('warns about a price change and brings an excess quantity back to the stock', async () => {
    installFakeCart([makeProduct({ stock: 1 })], [[makeProduct({ stock: 1 }), 3]]);
    const answer = api.getCart.getMockImplementation()!;
    api.getCart.mockImplementation(async (id) => {
      const cart = await answer(id);
      cart.items.forEach((item) => (item.priceAtAdd = 1));
      return cart;
    });
    renderApp('/cart');

    expect(await screen.findByText('Le prix a changé depuis l’ajout.')).toBeInTheDocument();
    expect(screen.getByText('Stock disponible : 1.')).toBeInTheDocument();
    await userEvent.click(decrease());

    expect(api.updateCartItem).toHaveBeenCalledWith('cart-1', 'p1', 1);
  });

  it('offers to retry when the cart cannot be loaded', async () => {
    installFakeCart([keyboard], [[keyboard, 1]]);
    api.getCart.mockRejectedValueOnce(new ApiError('NETWORK_ERROR'));
    renderApp('/cart');

    await userEvent.click(await screen.findByRole('button', { name: 'Réessayer' }));

    expect(await total(/49,900\sDT/)).toBeInTheDocument();
  });
});
