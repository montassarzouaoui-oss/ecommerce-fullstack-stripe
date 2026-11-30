// What the browser remembers about the visitor's session.
const TOKEN = 'token';
const GUEST = 'continueAsGuest';

/** Fired when the API rejects the saved token, so the app can sign out. */
export const SESSION_EXPIRED = 'session-expired';

export const readToken = (): string | null => localStorage.getItem(TOKEN);
export const saveToken = (token: string): void => localStorage.setItem(TOKEN, token);
export const forgetToken = (): void => localStorage.removeItem(TOKEN);

// Kept for this browser tab only: the question is asked again next time.
export const choseGuest = (): boolean => sessionStorage.getItem(GUEST) === 'yes';
export const rememberGuest = (): void => sessionStorage.setItem(GUEST, 'yes');
export const forgetGuest = (): void => sessionStorage.removeItem(GUEST);

/** Only paths of this site are accepted as a destination after sign-in. */
export function safeNextPath(next: string | null): string {
  return next && /^\/(?![/\\])/.test(next) ? next : '/';
}
