const fs = require('fs');
const path = require('path');
const User = require('../models/User');
const Post = require('../models/Post');
const Follow = require('../models/Follow');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const { attachLikedByMe } = require('../utils/postHelpers');
const { getPagination } = require('../utils/pagination');

// @route  GET /api/users/:username
// @access Public (richer response if logged in)
const getProfile = asyncHandler(async (req, res) => {
  const user = await User.findOne({ username: req.params.username });
  if (!user) throw new ApiError(404, 'User not found');

  const [postsCount, followersCount, followingCount] = await Promise.all([
    Post.countDocuments({ author: user._id }),
    Follow.countDocuments({ following: user._id }),
    Follow.countDocuments({ follower: user._id }),
  ]);

  let isFollowedByMe = false;
  if (req.user) {
    isFollowedByMe = !!(await Follow.findOne({ follower: req.user.id, following: user._id }));
  }

  res.json({
    success: true,
    user: {
      ...user.toObject(),
      postsCount,
      followersCount,
      followingCount,
      isFollowedByMe,
      isMe: !!(req.user && req.user.id === String(user._id)),
    },
  });
});

// @route  PUT /api/users/me
// @access Private
const updateProfile = asyncHandler(async (req, res) => {
  const { bio, username } = req.body;
  const user = await User.findById(req.user.id);
  if (!user) throw new ApiError(404, 'User not found');

  if (username !== undefined && username !== user.username) {
    const existing = await User.findOne({ username });
    if (existing) throw new ApiError(409, 'Username is already taken');
    user.username = username;
  }
  if (bio !== undefined) user.bio = bio;

  await user.save();
  res.json({ success: true, user });
});

// @route  POST /api/users/me/avatar
// @access Private
const uploadAvatar = asyncHandler(async (req, res) => {
  if (!req.file) throw new ApiError(400, 'No image file provided');

  const user = await User.findById(req.user.id);
  if (!user) throw new ApiError(404, 'User not found');

  // best-effort cleanup of the old avatar file on disk
  if (user.avatarUrl && user.avatarUrl.startsWith('/uploads/avatars/')) {
    fs.unlink(path.join(__dirname, '..', user.avatarUrl), () => {});
  }

  user.avatarUrl = `/uploads/avatars/${req.file.filename}`;
  await user.save();

  res.json({ success: true, user });
});

// @route  GET /api/users/:username/posts
// @access Public (richer response if logged in)
const getUserPosts = asyncHandler(async (req, res) => {
  const user = await User.findOne({ username: req.params.username });
  if (!user) throw new ApiError(404, 'User not found');

  const { page, limit, skip } = getPagination(req.query);

  const posts = await Post.find({ author: user._id })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .populate('author', 'username avatarUrl');

  const postsWithLikeStatus = await attachLikedByMe(posts, req.user);
  res.json({ success: true, posts: postsWithLikeStatus, page, limit });
});

module.exports = { getProfile, updateProfile, uploadAvatar, getUserPosts };
