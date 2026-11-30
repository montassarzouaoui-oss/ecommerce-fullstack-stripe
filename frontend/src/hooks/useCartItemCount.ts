import { useEffect, useState } from 'react';
import { getCart } from '../api/cart';
import { ApiError } from '../api/errors';
import { forgetCartId, readCartId } from '../utils/cartStorage';

/** Number of units in the saved cart. The CartContext (Phase 7) will replace this hook. */
export function useCartItemCount(): number {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const cartId = readCartId();
    if (!cartId) return;

    let active = true;
    getCart(cartId)
      .then((cart) => {
        if (active) setCount(cart.itemCount);
      })
      .catch((error: unknown) => {
        // The cart expired: stop asking for it. Other errors leave the count at 0.
        if (error instanceof ApiError && error.status === 404) forgetCartId();
      });

    return () => {
      active = false;
    };
  }, []);

  return count;
}
