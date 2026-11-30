// The browser only keeps the cart identifier; the cart itself lives in the database.
const KEY = 'cartId';

export const readCartId = (): string | null => localStorage.getItem(KEY);

export const saveCartId = (cartId: string): void => localStorage.setItem(KEY, cartId);

export const forgetCartId = (): void => localStorage.removeItem(KEY);
