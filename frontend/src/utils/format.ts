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
  digital: 'Cartes et abonnements',
  packs: 'Packs',
};

export const isCategory = (value: string | null): value is Category =>
  value !== null && value in CATEGORY_LABELS;

/** A length of time in seconds, e.g. "45 s", "2 min 05 s" or "3 h 12 min". */
export function formatDuration(seconds: number): string {
  const total = Math.max(0, Math.round(seconds));
  const pad = (value: number) => String(value).padStart(2, '0');
  if (total < 60) return `${total} s`;
  if (total < 3600) return `${Math.floor(total / 60)} min ${pad(total % 60)} s`;
  return `${Math.floor(total / 3600)} h ${pad(Math.floor((total % 3600) / 60))} min`;
}

/** The reduction in whole percent, e.g. 15 for a price lowered from 100 to 85. */
export const discountPercent = (price: number, oldPrice: number): number =>
  Math.round(((oldPrice - price) / oldPrice) * 100);

/** e.g. "01/12/2026 14:05" */
export const formatDateTime = (iso: string): string =>
  new Date(iso).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' });
