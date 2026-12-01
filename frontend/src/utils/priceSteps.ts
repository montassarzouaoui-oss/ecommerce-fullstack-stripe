// The positions of the price slider, in dinars. They are closer together at the low
// end, where most products are: an even scale would make small budgets hard to pick.

/** [first amount, last amount, step] */
const BANDS = [
  [0, 100, 10],
  [125, 500, 25],
  [550, 1500, 50],
  [1600, 3000, 100],
  [3250, 6000, 250],
  [6500, 9000, 500],
];

export const PRICE_STEPS = BANDS.flatMap(([first, last, step]) =>
  Array.from({ length: (last - first) / step + 1 }, (_, index) => first + index * step),
);

export const LAST_STEP = PRICE_STEPS.length - 1;

/** The numbers written under the track. */
export const PRICE_MARKS = [0, 100, 500, 1500, 3000, 9000];

/** The position closest to an amount, or `fallback` when there is no limit. */
export function stepOf(dinars: string, fallback: number): number {
  if (!/^\d{1,5}$/.test(dinars)) return fallback;

  const distance = (step: number) => Math.abs(PRICE_STEPS[step] - Number(dinars));
  return PRICE_STEPS.reduce((best, _, step) => (distance(step) < distance(best) ? step : best), 0);
}

export const formatDinars = (dinars: number): string => dinars.toLocaleString('fr-FR');
