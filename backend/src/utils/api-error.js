/** An expected error that is safe to show to the client. */
class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

const notFound = (message) => new ApiError(404, 'NOT_FOUND', message);

module.exports = { ApiError, notFound };
