const { checkoutBody } = require('../src/utils/schemas');
const { COUNTRIES, isPhone } = require('../src/utils/validation-rules');
const { CUSTOMER } = require('./helpers/db');

const cartId = '3f2b8c1e-9d4a-4c7b-8e21-5a6f0b9d1c34';
/** The fields refused for these changes to a valid customer. */
const refused = (changes) => {
  const result = checkoutBody.safeParse({ cartId, customer: { ...CUSTOMER, ...changes } });
  return result.success ? [] : result.error.issues.map((issue) => issue.path.join('.'));
};

describe('delivery details rules', () => {
  it('accepts a valid customer', () => {
    expect(refused({})).toEqual([]);
  });

  it.each([
    ['fullName', 'Amina 123'],
    ['fullName', '<script>'],
    ['phone', '12 34'],
    ['phone', '+216 20 123 456 abc'],
    ['phone', '((((((((('],
    ['address', '12345'],
    ['city', 'Tunis 2'],
    ['postalCode', '10025'],
    ['country', 'Atlantide'],
  ])('refuses %s = %p', (field, value) => {
    expect(refused({ [field]: value })).toContain(`customer.${field}`);
  });

  it.each([
    ['France', '75001'],
    ['Canada', 'H2X 1Y4'],
    ['Belgique', '1000'],
  ])('checks the postal code of %s', (country, postalCode) => {
    expect(refused({ country, postalCode })).toEqual([]);
    expect(refused({ country, postalCode: 'ABC' })).toEqual(['customer.postalCode']);
  });

  it('knows the countries and counts the digits of a phone number', () => {
    expect(COUNTRIES).toContain('Tunisie');
    expect(isPhone('20123456')).toBe(true);
    expect(isPhone('1234567')).toBe(false);
    expect(isPhone('1'.repeat(16))).toBe(false);
  });
});
