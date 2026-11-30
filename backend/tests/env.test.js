const loadEnv = () => {
  let env;
  jest.isolateModules(() => {
    env = require('../src/config/env');
  });
  return env;
};

describe('environment variables', () => {
  const original = { ...process.env };
  afterEach(() => Object.assign(process.env, original));

  it('refuses a live Stripe key without printing it', () => {
    process.env.STRIPE_SECRET_KEY = 'sk_live_example';

    expect(loadEnv).toThrow('live Stripe keys are forbidden');
    expect(loadEnv).not.toThrow('sk_live_example');
  });

  it('removes a trailing slash from the frontend address', () => {
    process.env.CLIENT_URL = 'https://shop.example/';

    expect(loadEnv().clientUrl).toBe('https://shop.example');
  });

  it('refuses an invalid port', () => {
    process.env.PORT = 'abc';

    expect(loadEnv).toThrow('PORT');
  });
});
