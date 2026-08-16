const jwt = require('jsonwebtoken');

// payload should be a small, non-sensitive object like { id, username }
const generateToken = (payload) => {
  return jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
};

module.exports = generateToken;
