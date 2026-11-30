import type { Cart } from '../types';

export interface CartState {
  /** null until a product is added for the first time. */
  cart: Cart | null;
  status: 'loading' | 'ready' | 'error';
  /** Why the saved cart could not be loaded. */
  error: string | null;
  /** Number of changes waiting for the API. */
  pending: number;
}

export type CartAction =
  | { type: 'loadStarted' }
  | { type: 'loaded'; cart: Cart | null }
  | { type: 'loadFailed'; error: string }
  | { type: 'changeStarted' }
  | { type: 'changeSucceeded'; cart: Cart }
  | { type: 'changeFailed' };

export const initialCartState = (hasSavedCart: boolean): CartState => ({
  cart: null,
  status: hasSavedCart ? 'loading' : 'ready',
  error: null,
  pending: 0,
});

/** Pure function: the next state depends only on the current state and the action. */
export function cartReducer(state: CartState, action: CartAction): CartState {
  switch (action.type) {
    case 'loadStarted':
      return { ...state, status: 'loading', error: null };
    case 'loaded':
      return { ...state, cart: action.cart, status: 'ready', error: null };
    case 'loadFailed':
      return { ...state, status: 'error', error: action.error };
    case 'changeStarted':
      return { ...state, pending: state.pending + 1 };
    case 'changeSucceeded':
      return { cart: action.cart, status: 'ready', error: null, pending: state.pending - 1 };
    case 'changeFailed':
      return { ...state, pending: state.pending - 1 };
  }
}
