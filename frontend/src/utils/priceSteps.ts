// The positions of the price slider, in dinars. They are closer together at the low
// end, where most products are: an even scale would make small budgets hard to pick.
export const PRICE_STEPS = [
  0, 20, 40, 60, 80, 100, 150, 200, 250, 300, 400, 500, 600, 750, 1000, 1250, 1500, 2000, 2500,
  3000, 4000, 5000, 6000, 7500, 9000,
];

const LAST = PRICE_STEPS.length - 1;

/** The position closest to a limit written in the address, or `fallback` without one. */
export function stepOf(dinars: string, fallback: number): number {
  if (!/^\d{1,5}$/.test(dinars)) return fallback;

  const distance = (step: number) => Math.abs(PRICE_STEPS[step] - Number(dinars));
  return PRICE_STEPS.reduce((best, _, step) => (distance(step) < distance(best) ? step : best), 0);
}

/** The right end means "no upper limit". */
export const priceLabel = (step: number): string =>
  `${PRICE_STEPS[step].toLocaleString('fr-FR')}\u00a0DT${step === LAST ? ' et +' : ''}`;
