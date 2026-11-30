/** @type {import('jest').Config} */
module.exports = {
  testEnvironment: 'jsdom',
  roots: ['<rootDir>/tests'],
  transform: {
    '^.+\\.tsx?$': ['ts-jest', { tsconfig: '<rootDir>/tsconfig.jest.json' }],
  },
  moduleNameMapper: {
    // src/utils/env.ts uses import.meta, which only Vite understands.
    '^.*/utils/env$': '<rootDir>/tests/mocks/env.ts',
    // Stylesheets have no meaning in tests.
    '\\.css$': '<rootDir>/tests/styleMock.cjs',
  },
  setupFilesAfterEnv: ['<rootDir>/tests/setup.ts'],
  collectCoverageFrom: [
    '<rootDir>/src/**/*.{ts,tsx}',
    '!<rootDir>/src/main.tsx',
    '!<rootDir>/src/utils/env.ts',
  ],
  coverageThreshold: {
    global: { statements: 80, branches: 70, functions: 80, lines: 80 },
  },
};
