import type { Category, Currency } from '../types';

const euros = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' });
// Dinars are written with their three decimals (millimes), followed by "DT".
const dinars = new Intl.NumberFormat('fr-FR', {
  minimumFractionDigits: 3,
  maximumFractionDigits: 3,
});

/**
 * Formats an amount given in the smallest unit of its currency:
 * 19990 millimes → "19,990 DT", 1999 euro cents → "19,99 €".
 */
export const formatPrice = (amount: number, currency: Currency = 'tnd'): string =>
  currency === 'eur' ? euros.format(amount / 100) : `${dinars.format(amount / 1000)}\u00a0DT`;

export const CATEGORY_LABELS: Record<Category, string> = {
  laptops: 'Ordinateurs portables',
  monitors: 'Écrans',
  peripherals: 'Périphériques',
  components: 'Composants',
  accessories: 'Accessoires',
};

export const isCategory = (value: string | null): value is Category =>
  value !== null && value in CATEGORY_LABELS;

/** The reduction in whole percent, e.g. 15 for a price lowered from 100 to 85. */
export const discountPercent = (price: number, oldPrice: number): number =>
  Math.round(((oldPrice - price) / oldPrice) * 100);
