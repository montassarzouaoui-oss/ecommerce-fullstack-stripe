import type { Category, Facets, Paginated, Product } from '../types';
import { client } from './client';

export type ProductSort = 'name' | 'price_asc' | 'price_desc';

export interface ProductQuery {
  sort?: ProductSort;
  /** In millimes. */
  minPrice?: number;
  maxPrice?: number;
  inStock?: boolean;
  incoming?: boolean;
  promo?: boolean;
  trending?: boolean;
  category?: Category;
  /** "Orvex,Pixora" */
  brand?: string;
  /** "RAM:16 Go|Dalle:IPS" */
  specs?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export async function listProducts(query: ProductQuery = {}): Promise<Paginated<Product>> {
  const { data } = await client.get<Paginated<Product>>('/products', { params: query });
  return data;
}

export async function getFacets(category?: Category): Promise<Facets> {
  const { data } = await client.get<Facets>('/products/facets', { params: { category } });
  return data;
}

export async function getProduct(id: string): Promise<Product> {
  const { data } = await client.get<Product>(`/products/${encodeURIComponent(id)}`);
  return data;
}
