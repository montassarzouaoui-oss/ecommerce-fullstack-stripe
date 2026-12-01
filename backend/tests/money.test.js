const { toChargeCents } = require('../src/utils/money');
const seedData = require('../src/utils/seed-data');

describe('conversion to the charged currency', () => {
  it.each([
    [3400, 100],
    [339000, 9971],
    [10, 0],
    [0, 0],
  ])('charges %i millimes as %i euro cents', (millimes, cents) => {
    expect(toChargeCents(millimes)).toBe(cents);
  });

  it('keeps whole millimes in the sample catalog', () => {
    for (const { price } of seedData) {
      expect(Number.isInteger(price)).toBe(true);
      // Stripe-friendly and readable: never finer than 100 millimes.
      expect(price % 100).toBe(0);
    }
  });

  it('offers a wide range of prices and some products on their way', () => {
    const prices = seedData.map((product) => product.price);

    expect(Math.min(...prices)).toBeLessThan(20000);
    expect(Math.max(...prices)).toBeGreaterThan(5000000);
    expect(new Set(prices).size).toBeGreaterThan(prices.length * 0.7);
    expect(seedData.filter((product) => product.incoming).length).toBeGreaterThanOrEqual(5);
  });
});
