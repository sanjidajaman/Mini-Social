// Avoids repeating try/catch in every controller. Wrap any async route
// handler: asyncHandler(async (req, res) => { ... }) and thrown errors
// (or rejected promises) are automatically passed to next(err).
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = asyncHandler;
