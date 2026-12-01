import { useCallback, useEffect, useMemo, useReducer, useRef, type ReactNode } from 'react';
import * as cartApi from '../api/cart';
import { errorMessage, isNotFound } from '../api/errors';
import type { Cart } from '../types';
import { forgetCartId, readCartId, saveCartId } from '../utils/cartStorage';
import { onServerReady } from '../utils/serverActivity';
import { CartContext, type CartContextValue } from './cartContext';
import { cartReducer, initialCartState } from './cartReducer';

/** The saved cart, or null if there is none or it expired. */
async function fetchSavedCart(): Promise<Cart | null> {
  const cartId = readCartId();
  if (!cartId) return null;

  try {
    return await cartApi.getCart(cartId);
  } catch (error) {
    if (!isNotFound(error)) throw error;
    forgetCartId();
    return null;
  }
}

async function createSavedCart(): Promise<string> {
  const { cartId } = await cartApi.createCart();
  saveCartId(cartId);
  return cartId;
}

/** Adds to the saved cart, creating one first if there is none or it expired. */
async function addToSavedCart(productId: string, quantity: number): Promise<Cart> {
  const cartId = readCartId() ?? (await createSavedCart());

  try {
    return await cartApi.addCartItem(cartId, productId, quantity);
  } catch (error) {
    // 404 means the cart or the product is gone. Only a missing cart can be fixed.
    if (!isNotFound(error) || (await fetchSavedCart())) throw error;
    return cartApi.addCartItem(await createSavedCart(), productId, quantity);
  }
}

function requireCartId(): string {
  const cartId = readCartId();
  if (!cartId) throw new Error('There is no cart to change');
  return cartId;
}

export default function CartProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(cartReducer, null, () =>
    initialCartState(readCartId() !== null),
  );
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  /** Runs API calls one after the other, so quick clicks cannot conflict. */
  const enqueue = useCallback(<T,>(task: () => Promise<T>): Promise<T> => {
    const result = queue.current.then(task);
    queue.current = result.catch(() => undefined);
    return result;
  }, []);

  const load = useCallback(
    () =>
      enqueue(async () => {
        try {
          dispatch({ type: 'loaded', cart: await fetchSavedCart() });
        } catch (error) {
          dispatch({ type: 'loadFailed', error: errorMessage(error) });
        }
      }),
    [enqueue],
  );

  useEffect(() => {
    void load();
  }, [load]);

  const refresh = useCallback(() => {
    dispatch({ type: 'loadStarted' });
    return load();
  }, [load]);

  // A cart that could not be loaded is asked for again once the server answers.
  const failedToLoad = state.status === 'error';
  useEffect(() => {
    if (failedToLoad) return onServerReady(() => void refresh());
  }, [failedToLoad, refresh]);

  const change = useCallback(
    (operation: () => Promise<Cart>) => {
      dispatch({ type: 'changeStarted' });

      return enqueue(async () => {
        try {
          dispatch({ type: 'changeSucceeded', cart: await operation() });
        } catch (error) {
          dispatch({ type: 'changeFailed' });
          // Show what the server really holds (stock, conflict, expired cart).
          await fetchSavedCart()
            .then((cart) => dispatch({ type: 'loaded', cart }))
            .catch(() => undefined);
          throw error;
        }
      });
    },
    [enqueue],
  );

  const value = useMemo<CartContextValue>(
    () => ({
      ...state,
      itemCount: state.cart?.itemCount ?? 0,
      total: state.cart?.total ?? 0,
      isUpdating: state.pending > 0,
      addItem: (productId, quantity = 1) => change(() => addToSavedCart(productId, quantity)),
      updateQuantity: (productId, quantity) =>
        change(async () => cartApi.updateCartItem(requireCartId(), productId, quantity)),
      removeItem: (productId) =>
        change(async () => cartApi.removeCartItem(requireCartId(), productId)),
      clear: () => change(async () => cartApi.clearCart(requireCartId())),
      refresh,
    }),
    [state, change, refresh],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
