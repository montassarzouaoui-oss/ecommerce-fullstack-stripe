import type { Product } from '../types';

/** Lower case without accents, so that "ecran" matches "Écran". */
export const simplify = (text: string): string =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();

/** Products whose name contains every typed word, even partially. */
export function suggest(products: Product[], query: string, limit = 6): Product[] {
  const words = simplify(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];

  return products
    .filter((product) => words.every((word) => simplify(product.name).includes(word)))
    .slice(0, limit);
}
