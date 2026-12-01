const { MILLIMES_PER_EURO } = require('./constants');

/** Converts a shop amount (millimes) into the amount charged to the card (euro cents). */
const toChargeCents = (millimes) => Math.round((millimes * 100) / MILLIMES_PER_EURO);

module.exports = { toChargeCents };
