import type { CustomerDetails } from '../types';

// What the browser remembers about the visitor's session.
const TOKEN = 'token';
const GUEST = 'continueAsGuest';
const DETAILS = 'checkoutDetails';

/** Fired when the API rejects the saved token, so the app can sign out. */
export const SESSION_EXPIRED = 'session-expired';

export const readToken = (): string | null => localStorage.getItem(TOKEN);
export const saveToken = (token: string): void => localStorage.setItem(TOKEN, token);
export const forgetToken = (): void => localStorage.removeItem(TOKEN);

// Once chosen, the sign-in question is not asked again until the visitor signs out.
export const choseGuest = (): boolean => localStorage.getItem(GUEST) === 'yes';
export const rememberGuest = (): void => localStorage.setItem(GUEST, 'yes');

// Personal data: kept for this browser tab only, to avoid typing it twice.
export function readDetails(): Partial<CustomerDetails> {
  try {
    return JSON.parse(sessionStorage.getItem(DETAILS) ?? '{}') as Partial<CustomerDetails>;
  } catch {
    return {};
  }
}
export const saveDetails = (details: CustomerDetails): void =>
  sessionStorage.setItem(DETAILS, JSON.stringify(details));

/** Called on sign-out: the next visitor starts clean. */
export function forgetVisitor(): void {
  localStorage.removeItem(GUEST);
  sessionStorage.removeItem(DETAILS);
}

/** Only paths of this site are accepted as a destination after sign-in. */
export function safeNextPath(next: string | null): string {
  return next && /^\/(?![/\\])/.test(next) ? next : '/';
}
