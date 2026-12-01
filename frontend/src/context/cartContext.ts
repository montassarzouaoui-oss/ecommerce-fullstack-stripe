import { createContext } from 'react';
import type { CartState } from './cartReducer';

export interface CartContextValue extends CartState {
  /** Units in the cart. */
  itemCount: number;
  /** Total in millimes, computed by the API. */
  total: number;
  isUpdating: boolean;
  /** The change functions reject with an ApiError if the API refuses. */
  addItem: (productId: string, quantity?: number) => Promise<void>;
  updateQuantity: (productId: string, quantity: number) => Promise<void>;
  removeItem: (productId: string) => Promise<void>;
  clear: () => Promise<void>;
  /** Reads the cart again, e.g. after a payment emptied it. */
  refresh: () => Promise<void>;
}

export const CartContext = createContext<CartContextValue | null>(null);
