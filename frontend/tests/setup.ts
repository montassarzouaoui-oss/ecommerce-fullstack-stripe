import '@testing-library/jest-dom';
import { TextDecoder, TextEncoder } from 'node:util';

// Accounts are off unless a test configures this mock: no request leaves the tests.
jest.mock('../src/api/auth');

// The home page rows stay empty unless a test fills them.
jest.mock('../src/api/home', () => ({
  listTrending: jest.fn(() => new Promise(() => {})),
  listPacks: jest.fn(() => new Promise(() => {})),
}));

// The server status widget never gets an answer unless a test provides one.
jest.mock('../src/api/health', () => ({
  getHealth: jest.fn(() => new Promise(() => {})),
}));

// jsdom lacks these browser globals, which React Router needs.
Object.assign(globalThis, { TextDecoder, TextEncoder });

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});
