const multer = require('multer');

// Catches any request that didn't match a route above this point.
const notFound = (req, res) => {
  res.status(404).json({ success: false, message: `Route not found: ${req.method} ${req.originalUrl}` });
};

// Must be registered last. Express recognizes it as an error handler
// because it takes 4 arguments.
const errorHandler = (err, req, res, next) => { // eslint-disable-line no-unused-vars
  if (process.env.NODE_ENV !== 'test') {
    console.error(err);
  }

  // Mongoose schema validation errors
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ success: false, message: messages[0], errors: messages });
  }

  // Mongoose duplicate key (unique index) errors
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    return res.status(409).json({ success: false, message: `That ${field} is already in use` });
  }

  // Malformed ObjectId in a route param (e.g. /api/posts/not-a-valid-id)
  if (err.name === 'CastError') {
    return res.status(400).json({ success: false, message: `Invalid ${err.path}` });
  }

  // File upload errors (size limit, unexpected field, etc.)
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ success: false, message: err.message });
  }

  // Anything thrown via `new ApiError(status, message)`, or a plain Error
  const statusCode = err.statusCode && err.statusCode >= 400 ? err.statusCode : 500;
  res.status(statusCode).json({
    success: false,
    message: statusCode === 500 ? 'Something went wrong on the server' : err.message,
  });
};

module.exports = { notFound, errorHandler };
