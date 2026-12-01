// The scale of the price slider: every whole dinar from 0 up to the ceiling.

/** The right end of the slider, which means "no upper limit". */
export const PRICE_CEILING = 9000;

/** The numbers written under the track, evenly spaced. */
export const PRICE_MARKS = [0, 2250, 4500, 6750, PRICE_CEILING];

/** Where a handle sits for an amount, or `fallback` when there is no limit. */
export function sliderValue(dinars: string, fallback: number): number {
  return /^\d{1,5}$/.test(dinars) ? Math.min(Number(dinars), PRICE_CEILING) : fallback;
}

export const formatDinars = (dinars: number): string => dinars.toLocaleString('fr-FR');
