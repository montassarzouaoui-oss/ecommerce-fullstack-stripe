import '@testing-library/jest-dom';
import { TextDecoder, TextEncoder } from 'node:util';

// Accounts are off unless a test configures this mock: no request leaves the tests.
jest.mock('../src/api/auth');

// jsdom lacks these browser globals, which React Router needs.
Object.assign(globalThis, { TextDecoder, TextEncoder });

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});
