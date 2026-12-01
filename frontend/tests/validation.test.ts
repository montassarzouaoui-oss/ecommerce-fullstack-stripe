import {
  accountErrors,
  detailsErrors,
  emailError,
  nameError,
  newPasswordError,
  passwordChecks,
  phoneError,
} from '../src/utils/validation';
import { DETAILS } from './helpers/fixtures';

describe('field rules', () => {
  it.each(['Amina', 'Jean-Pierre', 'Éléonore d’Arc'])('accepts the name %s', (name) => {
    expect(nameError(name)).toBeUndefined();
  });

  it.each(['', 'A', 'Amina2', '<b>', 'x'.repeat(81)])('refuses the name %p', (name) => {
    expect(nameError(name)).toBeDefined();
  });

  it('checks email addresses', () => {
    expect(emailError('amina@example.com')).toBeUndefined();
    expect(emailError('amina@example')).toMatch(/valide/);
    expect(emailError(' ')).toMatch(/obligatoire/);
  });

  it('checks phone numbers', () => {
    expect(phoneError('+216 20 123 456')).toBeUndefined();
    expect(phoneError('123')).toMatch(/entre 8 et 15/);
    expect(phoneError('20 123 abc')).toMatch(/chiffres/);
    expect(phoneError('')).toMatch(/obligatoire/);
  });
});

describe('delivery details', () => {
  it('accepts complete details', () => {
    expect(detailsErrors(DETAILS)).toEqual({});
  });

  it('adapts the postal code to the country', () => {
    expect(detailsErrors({ ...DETAILS, country: 'France' }).postalCode).toMatch('75001');
    expect(detailsErrors({ ...DETAILS, country: 'France', postalCode: '75001' })).toEqual({});
  });

  it('reports each wrong field', () => {
    const errors = detailsErrors({
      ...DETAILS,
      address: '12',
      city: '',
      postalCode: '',
      country: 'Atlantide',
    });

    expect(Object.keys(errors).sort()).toEqual(['address', 'city', 'country', 'postalCode']);
    expect(detailsErrors({ ...DETAILS, address: '123456' }).address).toMatch(/rue/);
    expect(detailsErrors({ ...DETAILS, address: '' }).address).toMatch(/obligatoire/);
  });
});

describe('account', () => {
  const values = { name: 'Amina', email: 'a@b.tn', password: 'secret12', confirmation: 'secret12' };

  it('lists which password rules are met', () => {
    expect(passwordChecks('abc').map((check) => check.met)).toEqual([false, true, false]);
  });

  it('refuses weak or too long passwords', () => {
    expect(newPasswordError('')).toMatch(/obligatoire/);
    expect(newPasswordError('abcdefgh')).toMatch(/règles/);
    expect(newPasswordError('a1' + 'é'.repeat(40))).toMatch(/trop long/);
  });

  it('asks for a matching confirmation when registering only', () => {
    expect(accountErrors(values, true)).toEqual({});
    expect(accountErrors({ ...values, confirmation: 'other' }, true).confirmation).toMatch(
      /différents/,
    );
    expect(accountErrors({ ...values, confirmation: '' }, true).confirmation).toMatch(/Confirmez/);
    // An older password may not follow today's rules.
    expect(accountErrors({ ...values, password: 'old' }, false)).toEqual({});
    expect(accountErrors({ ...values, password: '' }, false).password).toBeDefined();
  });
});
