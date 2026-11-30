import '@testing-library/jest-dom';
import { TextDecoder, TextEncoder } from 'node:util';

// jsdom lacks these browser globals, which React Router needs.
Object.assign(globalThis, { TextDecoder, TextEncoder });

beforeEach(() => localStorage.clear());
