import type { Category } from '../types';

const euros = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' });

/** Formats an amount in cents, e.g. 1999 → "19,99 €". */
export const formatPrice = (cents: number): string => euros.format(cents / 100);

export const CATEGORY_LABELS: Record<Category, string> = {
  laptops: 'Ordinateurs portables',
  monitors: 'Écrans',
  peripherals: 'Périphériques',
  components: 'Composants',
  accessories: 'Accessoires',
};

export const isCategory = (value: string | null): value is Category =>
  value !== null && value in CATEGORY_LABELS;
