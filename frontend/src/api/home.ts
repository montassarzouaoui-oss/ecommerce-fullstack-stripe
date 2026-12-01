// The two selections of the home page.
import { listProducts } from './products';

export const listTrending = () => listProducts({ trending: true, limit: 10 });

export const listPacks = () => listProducts({ category: 'packs', limit: 12 });
