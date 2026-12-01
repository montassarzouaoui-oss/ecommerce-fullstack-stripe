import { formatPrice } from '../src/utils/format';

const plain = (text: string) => text.replace(/\s/g, ' ');

it('writes dinars with their millimes', () => {
  expect(plain(formatPrice(339000))).toBe('339,000 DT');
  expect(plain(formatPrice(1849500))).toBe('1 849,500 DT');
});

it('writes the amounts charged in euros', () => {
  expect(plain(formatPrice(9971, 'eur'))).toBe('99,71 €');
});
