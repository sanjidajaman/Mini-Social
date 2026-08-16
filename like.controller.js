const Post = require('../models/Post');
const Like = require('../models/Like');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');

// @route  POST /api/posts/:id/like
// @access Private
const likePost = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post) throw new ApiError(404, 'Post not found');

  const existing = await Like.findOne({ post: post._id, user: req.user.id });
  if (existing) throw new ApiError(409, 'Post already liked');

  await Like.create({ post: post._id, user: req.user.id });
  post.likesCount += 1;
  await post.save();

  res.status(201).json({ success: true, likesCount: post.likesCount, isLikedByMe: true });
});

// @route  DELETE /api/posts/:id/like
// @access Private
const unlikePost = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post) throw new ApiError(404, 'Post not found');

  const result = await Like.findOneAndDelete({ post: post._id, user: req.user.id });
  if (!result) throw new ApiError(400, 'Post not liked yet');

  post.likesCount = Math.max(0, post.likesCount - 1);
  await post.save();

  res.json({ success: true, likesCount: post.likesCount, isLikedByMe: false });
});

// @route  GET /api/posts/:id/likes
// @access Public
const getLikes = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post) throw new ApiError(404, 'Post not found');

  const likes = await Like.find({ post: post._id })
    .sort({ createdAt: -1 })
    .populate('user', 'username avatarUrl');

  res.json({ success: true, likes: likes.map((l) => l.user) });
});

module.exports = { likePost, unlikePost, getLikes };
