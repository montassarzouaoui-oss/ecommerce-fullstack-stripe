import { createContext } from 'react';

export type ToastKind = 'success' | 'error' | 'info';

export interface ToastOptions {
  message: string;
  kind?: ToastKind;
  /** An optional button, e.g. "Voir le panier" or "Annuler". */
  action?: { label: string; run: () => void };
}

export type ShowToast = (toast: ToastOptions) => void;

export const ToastContext = createContext<ShowToast | null>(null);
