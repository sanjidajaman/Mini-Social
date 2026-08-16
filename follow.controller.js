const User = require('../models/User');
const Follow = require('../models/Follow');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');

// @route  POST /api/users/:username/follow
// @access Private
const followUser = asyncHandler(async (req, res) => {
  const targetUser = await User.findOne({ username: req.params.username });
  if (!targetUser) throw new ApiError(404, 'User not found');

  if (String(targetUser._id) === req.user.id) {
    throw new ApiError(400, "You can't follow yourself");
  }

  const existing = await Follow.findOne({ follower: req.user.id, following: targetUser._id });
  if (existing) throw new ApiError(409, 'Already following this user');

  await Follow.create({ follower: req.user.id, following: targetUser._id });
  res.status(201).json({ success: true, message: `Now following ${targetUser.username}` });
});

// @route  DELETE /api/users/:username/follow
// @access Private
const unfollowUser = asyncHandler(async (req, res) => {
  const targetUser = await User.findOne({ username: req.params.username });
  if (!targetUser) throw new ApiError(404, 'User not found');

  const result = await Follow.findOneAndDelete({ follower: req.user.id, following: targetUser._id });
  if (!result) throw new ApiError(400, 'You are not following this user');

  res.json({ success: true, message: `Unfollowed ${targetUser.username}` });
});

// @route  GET /api/users/:username/followers
// @access Public
const getFollowers = asyncHandler(async (req, res) => {
  const user = await User.findOne({ username: req.params.username });
  if (!user) throw new ApiError(404, 'User not found');

  const follows = await Follow.find({ following: user._id })
    .sort({ createdAt: -1 })
    .populate('follower', 'username avatarUrl bio');

  res.json({ success: true, followers: follows.map((f) => f.follower) });
});

// @route  GET /api/users/:username/following
// @access Public
const getFollowing = asyncHandler(async (req, res) => {
  const user = await User.findOne({ username: req.params.username });
  if (!user) throw new ApiError(404, 'User not found');

  const follows = await Follow.find({ follower: user._id })
    .sort({ createdAt: -1 })
    .populate('following', 'username avatarUrl bio');

  res.json({ success: true, following: follows.map((f) => f.following) });
});

module.exports = { followUser, unfollowUser, getFollowers, getFollowing };
