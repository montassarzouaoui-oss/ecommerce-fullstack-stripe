const { ApiError } = require('../utils/api-error');

/**
 * Checks request data against zod schemas, e.g. validate({ params, query, body }).
 * Controllers read the parsed values from req.validated, never the raw input.
 */
function validate(schemas) {
  return (req, res, next) => {
    const validated = {};
    const details = [];

    for (const [part, schema] of Object.entries(schemas)) {
      const result = schema.safeParse(req[part] ?? {});

      if (result.success) {
        validated[part] = result.data;
      } else {
        details.push(
          ...result.error.issues.map((issue) => ({
            field: [part, ...issue.path].join('.'),
            message: issue.message,
          })),
        );
      }
    }

    if (details.length > 0) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'Invalid request', details);
    }

    req.validated = validated;
    next();
  };
}

module.exports = validate;
