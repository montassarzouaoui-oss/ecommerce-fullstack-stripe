import { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { client } from '../src/api/client';
import { ApiError } from '../src/api/errors';
import { listProducts } from '../src/api/products';

/** Makes the next request fail the way Axios would, without any network. */
function failWith(response?: { status: number; data: unknown }) {
  client.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
    throw new AxiosError(
      'failed',
      'ERR',
      config,
      {},
      response && { ...response, statusText: '', headers: {}, config },
    );
  };
}

const caught = () => listProducts().catch((error: unknown) => error as ApiError);

describe('API client', () => {
  it('calls the configured base URL with the query', async () => {
    const adapter = jest.fn(async (config: InternalAxiosRequestConfig) => ({
      data: { data: [] },
      status: 200,
      statusText: 'OK',
      headers: {},
      config,
    }));
    client.defaults.adapter = adapter;

    await listProducts({ category: 'monitors', page: 2 });

    expect(adapter.mock.calls[0][0]).toMatchObject({
      baseURL: 'http://api.test/api',
      url: '/products',
      params: { category: 'monitors', page: 2 },
    });
  });

  it('turns an API error into a French message with its code', async () => {
    failWith({
      status: 409,
      data: { error: { code: 'INSUFFICIENT_STOCK', details: { available: 2 } } },
    });

    expect(await caught()).toMatchObject({
      status: 409,
      code: 'INSUFFICIENT_STOCK',
      message: 'Stock insuffisant pour ce produit.',
      details: { available: 2 },
    });
  });

  it('reports a network error when there is no response', async () => {
    failWith();

    expect(await caught()).toMatchObject({ code: 'NETWORK_ERROR', status: undefined });
  });

  it('uses a generic message for an unexpected response', async () => {
    failWith({ status: 502, data: '<html>Bad gateway</html>' });

    const error = await caught();

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ code: 'UNKNOWN', status: 502 });
  });
});
