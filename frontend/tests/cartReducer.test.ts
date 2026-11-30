import { cartReducer, initialCartState, type CartState } from '../src/context/cartReducer';
import { makeCart, makeProduct } from './helpers/fixtures';

const cart = makeCart([[makeProduct(), 2]]);
const ready: CartState = { cart, status: 'ready', error: null, pending: 0 };

describe('initialCartState', () => {
  it('loads only when a cart was saved', () => {
    expect(initialCartState(true).status).toBe('loading');
    expect(initialCartState(false).status).toBe('ready');
  });
});

describe('cartReducer', () => {
  it('stores a loaded cart and clears an earlier error', () => {
    const failed = cartReducer(initialCartState(true), { type: 'loadFailed', error: 'Panne' });

    expect(failed).toMatchObject({ status: 'error', error: 'Panne' });
    expect(cartReducer(failed, { type: 'loaded', cart })).toMatchObject({
      status: 'ready',
      error: null,
      cart,
    });
  });

  it('goes back to loading on a new load, keeping the cart', () => {
    expect(cartReducer(ready, { type: 'loadStarted' })).toMatchObject({ status: 'loading', cart });
  });

  it('counts the changes in progress', () => {
    const twice = cartReducer(cartReducer(ready, { type: 'changeStarted' }), {
      type: 'changeStarted',
    });
    const next = makeCart();

    expect(twice.pending).toBe(2);
    expect(cartReducer(twice, { type: 'changeSucceeded', cart: next })).toMatchObject({
      pending: 1,
      cart: next,
    });
    expect(cartReducer(twice, { type: 'changeFailed' })).toMatchObject({ pending: 1, cart });
  });

  it('does not modify the previous state', () => {
    const frozen = Object.freeze({ ...ready });

    expect(() => cartReducer(frozen, { type: 'changeStarted' })).not.toThrow();
    expect(frozen.pending).toBe(0);
  });
});
