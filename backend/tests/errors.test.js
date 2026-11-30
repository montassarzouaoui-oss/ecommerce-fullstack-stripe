// Error handling and validation: these requests never reach the database.
const request = require('supertest');
const app = require('../src/app');
const productService = require('../src/services/product.service');

const CART_ID = '3f2b8c1e-9d4a-4c7b-8e21-5a6f0b9d1c34';
const PRODUCT_ID = '0123456789abcdef01234567';

describe('error responses', () => {
  afterEach(() => jest.restoreAllMocks());

  it('returns 404 for an unknown route', async () => {
    const response = await request(app).get('/api/unknown');

    expect(response.status).toBe(404);
    expect(response.body.error).toMatchObject({ code: 'NOT_FOUND' });
  });

  it('returns 400 for a body that is not valid JSON', async () => {
    const response = await request(app)
      .post(`/api/cart/${CART_ID}/items`)
      .set('Content-Type', 'application/json')
      .send('{"productId":');

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('INVALID_JSON');
  });

  it.each([
    ['get', '/api/products/123', undefined, 'params.id'],
    ['get', '/api/products?page=0', undefined, 'query.page'],
    ['get', '/api/products?limit=500', undefined, 'query.limit'],
    ['get', '/api/products?category=furniture', undefined, 'query.category'],
    ['get', '/api/cart/not-a-uuid', undefined, 'params.cartId'],
    ['post', `/api/cart/${CART_ID}/items`, {}, 'body.productId'],
    ['post', `/api/cart/${CART_ID}/items`, { productId: PRODUCT_ID, quantity: 0 }, 'body.quantity'],
    ['patch', `/api/cart/${CART_ID}/items/${PRODUCT_ID}`, { quantity: -2 }, 'body.quantity'],
    ['patch', `/api/cart/${CART_ID}/items/${PRODUCT_ID}`, { quantity: 1.5 }, 'body.quantity'],
    ['patch', `/api/cart/${CART_ID}/items/${PRODUCT_ID}`, { quantity: '2' }, 'body.quantity'],
    ['delete', `/api/cart/${CART_ID}/items/abc`, undefined, 'params.productId'],
  ])('%s %s returns 400 and names the field', async (method, url, body, field) => {
    const response = await request(app)[method](url).send(body);

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(response.body.error.details.map((detail) => detail.field)).toContain(field);
  });

  it('hides the details of an unexpected error', async () => {
    jest.spyOn(productService, 'listProducts').mockRejectedValue(new Error('secret internals'));

    const response = await request(app).get('/api/products');

    expect(response.status).toBe(500);
    expect(response.body).toEqual({
      error: { code: 'INTERNAL_ERROR', message: 'Something went wrong' },
    });
  });
});

describe('CORS', () => {
  it('only allows the configured frontend origin', async () => {
    const response = await request(app).get('/api/health').set('Origin', 'https://evil.example');

    expect(response.headers['access-control-allow-origin']).toBe('http://localhost:5173');
  });
});
