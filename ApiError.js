// Lets controllers do `throw new ApiError(404, 'Post not found')`
// and have the central error middleware translate it into the right response.
class ApiError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
  }
}

module.exports = ApiError;
