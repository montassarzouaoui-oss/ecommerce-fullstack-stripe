// The back office's calls. It has its own client and token, so that nothing is shared
// with the customer's session.
import axios from 'axios';
import type {
  AdminCustomer,
  AdminOrder,
  AdminOverview,
  AdminProduct,
  OrderStatus,
  Paginated,
  ProductInput,
} from '../types';
import { env } from '../utils/env';
import { ADMIN_SIGNED_OUT, forgetAdminToken, readAdminToken } from '../utils/adminSession';
import { toApiError } from './errors';

export const adminClient = axios.create({ baseURL: `${env.apiUrl}/admin`, timeout: 60_000 });

adminClient.interceptors.request.use((config) => {
  const token = readAdminToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

adminClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    const apiError = toApiError(error);
    if (apiError.code === 'INVALID_TOKEN' || apiError.code === 'AUTH_REQUIRED') {
      forgetAdminToken();
      window.dispatchEvent(new Event(ADMIN_SIGNED_OUT));
    }
    return Promise.reject(apiError);
  },
);

export async function adminLogin(username: string, password: string): Promise<string> {
  const { data } = await adminClient.post<{ token: string }>('/login', { username, password });
  return data.token;
}

export async function getOverview(): Promise<AdminOverview> {
  const { data } = await adminClient.get<AdminOverview>('/overview');
  return data;
}

export async function listAdminProducts(query: {
  page: number;
  search?: string;
  category?: string;
  status?: string;
}): Promise<Paginated<AdminProduct>> {
  const { data } = await adminClient.get<Paginated<AdminProduct>>('/products', { params: query });
  return data;
}

export async function createProduct(product: ProductInput): Promise<AdminProduct> {
  const { data } = await adminClient.post<AdminProduct>('/products', product);
  return data;
}

export async function updateProduct(id: string, changes: ProductInput): Promise<AdminProduct> {
  const { data } = await adminClient.patch<AdminProduct>(`/products/${id}`, changes);
  return data;
}

export async function deleteProduct(id: string): Promise<void> {
  await adminClient.delete(`/products/${id}`);
}

export async function listAdminOrders(query: {
  page: number;
  status?: OrderStatus;
}): Promise<Paginated<AdminOrder>> {
  const { data } = await adminClient.get<Paginated<AdminOrder>>('/orders', { params: query });
  return data;
}

export async function cancelOrder(id: string): Promise<AdminOrder> {
  const { data } = await adminClient.post<AdminOrder>(`/orders/${id}/cancel`);
  return data;
}

/** Moves a paid order to its next delivery step. */
export async function advanceOrder(id: string): Promise<AdminOrder> {
  const { data } = await adminClient.post<AdminOrder>(`/orders/${id}/advance`);
  return data;
}

export async function listCustomers(page: number): Promise<Paginated<AdminCustomer>> {
  const { data } = await adminClient.get<Paginated<AdminCustomer>>('/customers', {
    params: { page },
  });
  return data;
}
