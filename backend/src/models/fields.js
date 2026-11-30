// Field definitions shared by several schemas.

/** A whole number of at least `min`. Used for quantities, stock and money. */
function integerField(min, extra = {}) {
  return {
    type: Number,
    required: true,
    min: [min, `{PATH} must be at least ${min}`],
    validate: { validator: Number.isSafeInteger, message: '{PATH} must be an integer' },
    ...extra,
  };
}

/** An amount of money in cents: 19,99 € is stored as 1999. */
const centsField = () => integerField(0);

module.exports = { integerField, centsField };
