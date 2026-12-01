const mongoose = require('mongoose');
const request = require('supertest');
const app = require('../src/app');

const { connected, disconnected } = mongoose.ConnectionStates;

describe('GET /api/health', () => {
  // No real database here: the connection state is set by hand.
  afterEach(() => {
    mongoose.connection.readyState = disconnected;
  });

  it('returns 200 when the database is connected', async () => {
    mongoose.connection.readyState = connected;

    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ status: 'ok', database: 'connected' });
  });

  it('reports no version outside a deployment, and how long it has been running', async () => {
    mongoose.connection.readyState = connected;

    const response = await request(app).get('/api/health');

    expect(response.body.version).toBeNull();
    expect(response.body.uptime).toEqual(expect.any(Number));
  });

  it('returns 503 when the database is disconnected', async () => {
    const response = await request(app).get('/api/health');

    expect(response.status).toBe(503);
    expect(response.body).toMatchObject({ status: 'degraded', database: 'disconnected' });
  });
});
