// Input rules for people's details. The frontend applies the same ones for instant
// feedback (frontend/src/utils/validation.ts); these are the ones that count.
const NAME = /^[\p{L}\p{M}][\p{L}\p{M}'’ .-]*$/u;
const PHONE_CHARACTERS = /^\+?[0-9 ().-]+$/;
const HAS_LETTER = /\p{L}/u;
const HAS_DIGIT = /\d/;

/** Postal code format of each country we deliver to. */
const POSTAL_CODES = Object.freeze({
  Tunisie: /^\d{4}$/,
  Algérie: /^\d{5}$/,
  Maroc: /^\d{5}$/,
  France: /^\d{5}$/,
  Belgique: /^\d{4}$/,
  Suisse: /^\d{4}$/,
  Canada: /^[A-Za-z]\d[A-Za-z] ?\d[A-Za-z]\d$/,
});

const COUNTRIES = Object.freeze(Object.keys(POSTAL_CODES));

const isPhone = (value) => {
  const digits = value.replace(/\D/g, '').length;
  return PHONE_CHARACTERS.test(value) && digits >= 8 && digits <= 15;
};

module.exports = { NAME, HAS_LETTER, HAS_DIGIT, POSTAL_CODES, COUNTRIES, isPhone };
