// The back office's session, kept apart from the customer's: another key, and only for
// this browser tab.
const TOKEN = 'adminToken';

/** Fired when the API rejects the token, so the page asks to sign in again. */
export const ADMIN_SIGNED_OUT = 'admin-signed-out';

/**
 * The public demonstration account: the form is filled in with it. These are not
 * secrets. Setting ADMIN_PASSWORD on the server makes them stop working.
 */
export const DEMO_ADMIN = { username: 'admin', password: 'admin-demo-2026' };

export const readAdminToken = (): string | null => sessionStorage.getItem(TOKEN);
export const saveAdminToken = (token: string): void => sessionStorage.setItem(TOKEN, token);
export const forgetAdminToken = (): void => sessionStorage.removeItem(TOKEN);
