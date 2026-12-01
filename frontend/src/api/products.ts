import type { Category, Paginated, Product } from '../types';
import { client } from './client';

export type ProductSort = 'name' | 'price_asc' | 'price_desc';

export interface ProductQuery {
  sort?: ProductSort;
  /** In millimes. */
  minPrice?: number;
  maxPrice?: number;
  inStock?: boolean;
  incoming?: boolean;
  category?: Category;
  search?: string;
  page?: number;
  limit?: number;
}

export async function listProducts(query: ProductQuery = {}): Promise<Paginated<Product>> {
  const { data } = await client.get<Paginated<Product>>('/products', { params: query });
  return data;
}

export async function getProduct(id: string): Promise<Product> {
  const { data } = await client.get<Product>(`/products/${encodeURIComponent(id)}`);
  return data;
}
