jest.mock('google-auth-library', () => {
  const verifyIdToken = jest.fn();
  return { OAuth2Client: jest.fn(() => ({ verifyIdToken })), verifyIdToken };
});

const jwt = require('jsonwebtoken');
const request = require('supertest');
const { verifyIdToken } = require('google-auth-library');
const app = require('../src/app');
const User = require('../src/models/user.model');
const { useDatabase } = require('./helpers/db');

useDatabase();
beforeEach(() => verifyIdToken.mockReset());

const account = { name: 'Amina', email: 'amina@example.com', password: 'correct horse 1' };
const register = (fields = {}) =>
  request(app)
    .post('/api/auth/register')
    .send({ ...account, ...fields });
const login = (email, password) => request(app).post('/api/auth/login').send({ email, password });
const me = (token) => request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);
const google = () => request(app).post('/api/auth/google').send({ credential: 'google-id-token' });

/** Makes Google vouch for this identity. */
const googleSays = (payload) =>
  verifyIdToken.mockResolvedValue({
    getPayload: () => ({
      sub: 'google-1',
      email: account.email,
      email_verified: true,
      name: 'Amina G',
      ...payload,
    }),
  });

describe('registration', () => {
  it('creates a customer, stores only a hash and returns a token', async () => {
    const response = await register({ email: '  Amina@Example.com ', role: 'admin' });

    expect(response.status).toBe(201);
    expect(response.body.user).toEqual({
      id: expect.any(String),
      name: 'Amina',
      email: 'amina@example.com',
      role: 'customer',
    });
    expect(response.body).not.toHaveProperty('user.passwordHash');
    const stored = await User.findById(response.body.user.id).select('+passwordHash');
    expect(stored.passwordHash).toMatch(/^\$2/);
    expect(stored.passwordHash).not.toContain(account.password);
    expect((await me(response.body.token)).body.email).toBe(account.email);
  });

  it('refuses an email already used', async () => {
    await register();

    const response = await register({ email: 'AMINA@example.com' });

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('EMAIL_TAKEN');
  });

  it('creates one account for simultaneous requests', async () => {
    const statuses = (await Promise.all([register(), register()])).map((r) => r.status);

    expect(statuses.sort()).toEqual([201, 409]);
    expect(await User.countDocuments()).toBe(1);
  });

  it.each([
    [{ email: 'nope' }, 'body.email'],
    [{ password: 'short' }, 'body.password'],
    [{ password: 'é'.repeat(40) }, 'body.password'],
    [{ name: '  ' }, 'body.name'],
    [{ name: 'R2D2' }, 'body.name'],
    [{ password: 'only letters here' }, 'body.password'],
    [{ password: '1234567890' }, 'body.password'],
  ])('rejects %p', async (fields, field) => {
    const response = await register(fields);

    expect(response.status).toBe(400);
    expect(response.body.error.details.map((d) => d.field)).toContain(field);
  });
});

describe('login', () => {
  beforeEach(() => register());

  it('returns a token for the right password', async () => {
    const response = await login('AMINA@example.com', account.password);

    expect(response.status).toBe(200);
    expect((await me(response.body.token)).status).toBe(200);
  });

  it('answers the same way for a wrong password and an unknown email', async () => {
    const wrong = await login(account.email, 'wrong password');
    const unknown = await login('nobody@example.com', account.password);

    expect(wrong.status).toBe(401);
    expect(unknown.body).toEqual(wrong.body);
  });
});

describe('tokens', () => {
  let user;
  beforeEach(async () => {
    user = (await register()).body.user;
  });

  const forge = (secret, options = {}) =>
    jwt.sign({ v: 0 }, secret, { subject: user.id, ...options });
  const secret = process.env.JWT_SECRET;

  it('requires one', async () => {
    const response = await request(app).get('/api/auth/me');

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('AUTH_REQUIRED');
  });

  it.each([
    ['signed with another secret', () => forge('x'.repeat(40))],
    ['expired', () => forge(secret, { expiresIn: -10 })],
    ['unsigned', () => forge(null, { algorithm: 'none' })],
    ['garbage', () => 'abc'],
  ])('refuses one that is %s', async (_label, make) => {
    const response = await me(make());

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('INVALID_TOKEN');
  });

  it('refuses one issued before the account revoked its tokens, or after deletion', async () => {
    const token = forge(secret);
    expect((await me(token)).status).toBe(200);

    await User.updateOne({ _id: user.id }, { tokenVersion: 1 });
    expect((await me(token)).status).toBe(401);

    await User.deleteMany({});
    expect((await me(token)).status).toBe(401);
  });

  it('also refuses a bad token on routes open to guests', async () => {
    const response = await request(app).post('/api/cart').set('Authorization', 'Bearer abc');

    expect(response.status).toBe(401);
  });
});

describe('Google sign-in', () => {
  it('verifies the token for this application and creates the account', async () => {
    googleSays();

    const response = await google();

    expect(response.status).toBe(200);
    expect(response.body.user).toMatchObject({ email: account.email, name: 'Amina G' });
    expect(verifyIdToken).toHaveBeenCalledWith({
      idToken: 'google-id-token',
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    expect((await me(response.body.token)).status).toBe(200);
  });

  it('finds the same account the next time, even if the email changed', async () => {
    googleSays();
    const first = await google();
    googleSays({ email: 'new@example.com' });

    const second = await google();

    expect(second.body.user.id).toBe(first.body.user.id);
    expect(await User.countDocuments()).toBe(1);
  });

  it('takes over a password account of the same email and ends its sessions', async () => {
    // Possibly registered by somebody who does not own the address.
    const earlier = (await register()).body;
    googleSays();

    const response = await google();

    expect(response.body.user.id).toBe(earlier.user.id);
    expect((await me(earlier.token)).status).toBe(401);
    expect((await login(account.email, account.password)).status).toBe(401);
    expect((await me(response.body.token)).status).toBe(200);
  });

  it.each([
    ['an unverified email', () => googleSays({ email_verified: false })],
    ['a rejected token', () => verifyIdToken.mockRejectedValue(new Error('bad signature'))],
  ])('refuses %s', async (_label, arrange) => {
    arrange();

    const response = await google();

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('INVALID_GOOGLE_TOKEN');
    expect(await User.countDocuments()).toBe(0);
  });
});

describe('configuration', () => {
  it('announces the available sign-in methods', async () => {
    const response = await request(app).get('/api/auth/config');

    expect(response.body).toEqual({
      enabled: true,
      googleClientId: process.env.GOOGLE_CLIENT_ID,
    });
  });

  it.each([
    [{ JWT_SECRET: '' }, { enabled: false, googleClientId: null }],
    [{ GOOGLE_CLIENT_ID: '<google_client_id>' }, { enabled: true, googleClientId: null }],
  ])('works without optional settings %p', async (settings, expected) => {
    const original = { ...process.env };
    Object.assign(process.env, settings);
    let isolated;
    jest.isolateModules(() => {
      isolated = require('../src/app');
    });
    Object.assign(process.env, original);

    expect((await request(isolated).get('/api/auth/config')).body).toEqual(expected);
    const attempt = await request(isolated).post('/api/auth/google').send({ credential: 'x' });
    expect(attempt.status).toBe(503);
    if (!expected.enabled) {
      const signUp = await request(isolated).post('/api/auth/register').send(account);
      expect(signUp.status).toBe(503);
    }
  });
});
