// The number a customer keeps to follow an order, e.g. "CMD-7K3F-9QXM".
const { randomInt } = require('node:crypto');

// Without 0/O and 1/I/L, which are confused when copied by hand.
const ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
const SHAPE = new RegExp(`^[${ALPHABET}]{8}$`);

const format = (code) => `CMD-${code.slice(0, 4)}-${code.slice(4)}`;

/** Random, not a counter: nobody can guess another customer's number from their own. */
function newOrderNumber() {
  let code = '';
  for (let i = 0; i < 8; i += 1) code += ALPHABET[randomInt(ALPHABET.length)];
  return format(code);
}

/** A code for a gift card or subscription. "DEMO" says it is worth nothing. */
function newDemoCode() {
  const group = () =>
    Array.from({ length: 4 }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');
  return `DEMO-${group()}-${group()}-${group()}`;
}

/** Forgives case, spaces and missing dashes or prefix. Returns null for anything else. */
function readOrderNumber(text) {
  const code = text
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .replace(/^CMD(?=.{8}$)/, '');
  return SHAPE.test(code) ? format(code) : null;
}

module.exports = { newOrderNumber, readOrderNumber, newDemoCode };
