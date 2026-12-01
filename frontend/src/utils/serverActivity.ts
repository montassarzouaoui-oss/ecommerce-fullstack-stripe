// What the rest of the application learns about the server, shared through window events.

const REQUEST = 'server:request';
const CONTACT = 'server:contact';
const READY = 'server:ready';

const listen = (name: string, listener: () => void) => {
  window.addEventListener(name, listener);
  return () => window.removeEventListener(name, listener);
};

const emit = (name: string) => window.dispatchEvent(new Event(name));

/** A request is leaving for the API. */
export const reportRequest = () => emit(REQUEST);
export const onRequest = (listener: () => void) => listen(REQUEST, listener);

/** The API answered: it is awake. */
export const reportContact = () => emit(CONTACT);
export const onContact = (listener: () => void) => listen(CONTACT, listener);

/** The API answers again after a wait: failed pages can reload. */
export const reportServerReady = () => emit(READY);
export const onServerReady = (listener: () => void) => listen(READY, listener);
