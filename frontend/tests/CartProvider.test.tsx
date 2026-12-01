import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { ApiError } from '../src/api/errors';
import CartProvider from '../src/context/CartProvider';
import { useCart } from '../src/hooks/useCart';
import { api, installFakeCart } from './helpers/fakeCartApi';
import { makeProduct } from './helpers/fixtures';

jest.mock('../src/api/cart');

const keyboard = makeProduct();
const wrapper = ({ children }: { children: ReactNode }) => <CartProvider>{children}</CartProvider>;

async function renderCart() {
  const hook = renderHook(useCart, { wrapper });
  await waitFor(() => expect(hook.result.current.status).not.toBe('loading'));
  return hook.result;
}

beforeEach(() => jest.resetAllMocks());

describe('CartProvider', () => {
  it('creates a cart only when the first product is added', async () => {
    installFakeCart([keyboard]);
    const result = await renderCart();
    expect(api.createCart).not.toHaveBeenCalled();

    await act(() => result.current.addItem('p1'));

    expect(localStorage.getItem('cartId')).toBe('new-1');
    expect(result.current).toMatchObject({ itemCount: 1, total: 49900, isUpdating: false });
  });

  it('replaces an expired cart when adding a product', async () => {
    installFakeCart([keyboard], [[keyboard, 1]]);
    const result = await renderCart();
    // The server forgot the cart while the page was open.
    localStorage.setItem('cartId', 'expired');

    await act(() => result.current.addItem('p1'));

    expect(localStorage.getItem('cartId')).toBe('new-1');
    expect(result.current.itemCount).toBe(1);
  });

  it('reports an unknown product without replacing the cart', async () => {
    installFakeCart([keyboard], [[keyboard, 1]]);
    api.addCartItem.mockRejectedValue(new ApiError('NOT_FOUND', 404));
    const result = await renderCart();

    await act(() => expect(result.current.addItem('gone')).rejects.toThrow('introuvable'));

    expect(api.createCart).not.toHaveBeenCalled();
    expect(localStorage.getItem('cartId')).toBe('cart-1');
  });

  it('sends changes one after the other', async () => {
    installFakeCart([keyboard], [[keyboard, 1]]);
    const result = await renderCart();
    const answerNormally = api.updateCartItem.getMockImplementation()!;
    let release = () => {};
    api.updateCartItem.mockImplementationOnce(async (...args) => {
      await new Promise<void>((resolve) => (release = resolve));
      return answerNormally(...args);
    });

    let both: Promise<unknown>;
    await act(async () => {
      both = Promise.all([
        result.current.updateQuantity('p1', 2),
        result.current.updateQuantity('p1', 3),
      ]);
    });
    expect(api.updateCartItem).toHaveBeenCalledTimes(1);
    expect(result.current.isUpdating).toBe(true);

    await act(async () => {
      release();
      await both;
    });

    expect(api.updateCartItem).toHaveBeenCalledTimes(2);
    expect(result.current).toMatchObject({ itemCount: 3, isUpdating: false });
  });

  it('reads the cart again after a refused change, and stays usable', async () => {
    const { carts } = installFakeCart([keyboard], [[keyboard, 1]]);
    api.updateCartItem.mockRejectedValueOnce(new ApiError('CONFLICT', 409));
    const result = await renderCart();
    carts.get('cart-1')!.set('p1', 4); // changed from another tab

    await act(() => expect(result.current.updateQuantity('p1', 2)).rejects.toThrow('a changé'));
    expect(result.current.itemCount).toBe(4);

    await act(() => result.current.removeItem('p1'));
    expect(result.current.itemCount).toBe(0);
  });

  it('shows a load error and recovers with refresh', async () => {
    installFakeCart([keyboard], [[keyboard, 2]]);
    api.getCart.mockRejectedValueOnce(new ApiError('NETWORK_ERROR'));
    const result = await renderCart();
    expect(result.current).toMatchObject({ status: 'error', itemCount: 0 });
    expect(localStorage.getItem('cartId')).toBe('cart-1');

    await act(() => result.current.refresh());

    expect(result.current).toMatchObject({ status: 'ready', itemCount: 2 });
  });

  it('refuses to change a cart that does not exist', async () => {
    installFakeCart([keyboard]);
    const result = await renderCart();

    await act(() => expect(result.current.clear()).rejects.toThrow());
  });

  it('must wrap the components that use the cart', () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});

    expect(() => renderHook(useCart)).toThrow('CartProvider');
  });
});
