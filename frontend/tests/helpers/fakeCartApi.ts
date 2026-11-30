// An in-memory cart behind the mocked API module, so that tests exercise real sequences.
// The test file must call jest.mock('../src/api/cart').
import * as cartApi from '../../src/api/cart';
import { ApiError } from '../../src/api/errors';
import type { Product } from '../../src/types';
import { saveCartId } from '../../src/utils/cartStorage';
import { makeCart } from './fixtures';

export const api = jest.mocked(cartApi);

export function installFakeCart(products: Product[], saved: [Product, number][] | null = null) {
  const carts = new Map<string, Map<string, number>>();
  let created = 0;

  const view = (cartId: string) => {
    const lines = carts.get(cartId);
    if (!lines) throw new ApiError('NOT_FOUND', 404);

    return makeCart(
      [...lines].map(([id, quantity]) => [products.find((p) => p.id === id)!, quantity]),
      cartId,
    );
  };
  const linesOf = (cartId: string) => {
    view(cartId);
    return carts.get(cartId)!;
  };

  api.createCart.mockImplementation(async () => {
    created += 1;
    carts.set(`new-${created}`, new Map());
    return view(`new-${created}`);
  });
  api.getCart.mockImplementation(async (cartId) => view(cartId));
  api.addCartItem.mockImplementation(async (cartId, productId, quantity = 1) => {
    const lines = linesOf(cartId);
    lines.set(productId, (lines.get(productId) ?? 0) + quantity);
    return view(cartId);
  });
  api.updateCartItem.mockImplementation(async (cartId, productId, quantity) => {
    linesOf(cartId).set(productId, quantity);
    return view(cartId);
  });
  api.removeCartItem.mockImplementation(async (cartId, productId) => {
    linesOf(cartId).delete(productId);
    return view(cartId);
  });
  api.clearCart.mockImplementation(async (cartId) => {
    linesOf(cartId).clear();
    return view(cartId);
  });

  if (saved) {
    carts.set('cart-1', new Map(saved.map(([product, quantity]) => [product.id, quantity])));
    saveCartId('cart-1');
  }

  return { carts };
}
