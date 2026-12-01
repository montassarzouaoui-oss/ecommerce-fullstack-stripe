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
      expect(price % 1000).toBe(0);
    }
  });
});
