const User = require('../models/User');
const generateToken = require('../utils/generateToken');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');

// Options shared between setting and clearing the cookie must match,
// or the browser won't recognize it as the same cookie to clear.
const baseCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
};

const sendAuthResponse = (res, user, statusCode = 200) => {
  const token = generateToken({ id: user._id, username: user.username });
  res.cookie('token', token, {
    ...baseCookieOptions,
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  });
  res.status(statusCode).json({ success: true, user });
};

// @route  POST /api/auth/signup
// @access Public
const signup = asyncHandler(async (req, res) => {
  const { username, email, password } = req.body;

  const existing = await User.findOne({ $or: [{ username }, { email: email.toLowerCase() }] });
  if (existing) {
    const field = existing.username === username ? 'Username' : 'Email';
    throw new ApiError(409, `${field} is already taken`);
  }

  const user = await User.create({ username, email, password });
  sendAuthResponse(res, user, 201);
});

// @route  POST /api/auth/login
// @access Public
const login = asyncHandler(async (req, res) => {
  const { identifier, password } = req.body; // identifier = username OR email

  const user = await User.findOne({
    $or: [{ username: identifier }, { email: identifier.toLowerCase() }],
  }).select('+password');

  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(401, 'Invalid username/email or password');
  }

  sendAuthResponse(res, user);
});

// @route  POST /api/auth/logout
// @access Public
const logout = asyncHandler(async (req, res) => {
  res.clearCookie('token', baseCookieOptions);
  res.json({ success: true, message: 'Logged out' });
});

// @route  GET /api/auth/me
// @access Private
const getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) throw new ApiError(404, 'User not found');
  res.json({ success: true, user });
});

module.exports = { signup, login, logout, getMe };
