const jwt = require('jsonwebtoken');

// Reads the JWT from the httpOnly cookie set at login/signup.
const readToken = (req) => req.cookies && req.cookies.token;

// Use on routes that require a logged-in user. Responds 401 if the
// cookie is missing, invalid, or expired.
const protect = (req, res, next) => {
  const token = readToken(req);
  if (!token) {
    return res.status(401).json({ success: false, message: 'Not authenticated' });
  }
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { id: decoded.id, username: decoded.username };
    next();
  } catch (err) {
    return res.status(401).json({ success: false, message: 'Invalid or expired session' });
  }
};

// Use on public routes whose response changes slightly for a logged-in
// viewer (e.g. "isFollowedByMe", "isLikedByMe"). Never blocks the request -
// if there's no token, or it's invalid, req.user is just left undefined.
const optionalAuth = (req, res, next) => {
  const token = readToken(req);
  if (!token) return next();
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { id: decoded.id, username: decoded.username };
  } catch (err) {
    // ignore invalid/expired token for optional auth - treat as logged out
  }
  next();
};

module.exports = { protect, optionalAuth };
