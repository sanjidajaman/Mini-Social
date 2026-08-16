const fs = require('fs');
const path = require('path');
const Post = require('../models/Post');
const Comment = require('../models/Comment');
const Like = require('../models/Like');
const Follow = require('../models/Follow');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const { attachLikedByMe } = require('../utils/postHelpers');
const { getPagination } = require('../utils/pagination');

const deleteFileIfLocal = (imageUrl) => {
  if (imageUrl) fs.unlink(path.join(__dirname, '..', imageUrl), () => {});
};

// @route  GET /api/posts/feed
// @access Private
// Shows posts from people the user follows (plus their own posts).
// Falls back to a global feed of everyone's posts if they follow no one yet.
const getFeed = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);

  const followedDocs = await Follow.find({ follower: req.user.id }).select('following');
  const followedIds = followedDocs.map((f) => f.following);
  const isFollowingFeed = followedIds.length > 0;

  const authorFilter = isFollowingFeed ? { author: { $in: [...followedIds, req.user.id] } } : {};

  const posts = await Post.find(authorFilter)
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .populate('author', 'username avatarUrl');

  const postsWithLikeStatus = await attachLikedByMe(posts, req.user);

  res.json({ success: true, posts: postsWithLikeStatus, page, limit, isFollowingFeed });
});

// @route  GET /api/posts/:id
// @access Public (richer response if logged in)
const getPost = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id).populate('author', 'username avatarUrl');
  if (!post) throw new ApiError(404, 'Post not found');

  const [postWithLikeStatus] = await attachLikedByMe([post], req.user);
  res.json({ success: true, post: postWithLikeStatus });
});

// @route  POST /api/posts
// @access Private
const createPost = asyncHandler(async (req, res) => {
  const imageUrl = req.file ? `/uploads/posts/${req.file.filename}` : '';

  const post = await Post.create({ author: req.user.id, text: req.body.text, imageUrl });
  await post.populate('author', 'username avatarUrl');

  res.status(201).json({ success: true, post: { ...post.toObject(), isLikedByMe: false } });
});

// @route  PUT /api/posts/:id
// @access Private (author only)
const updatePost = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post) throw new ApiError(404, 'Post not found');
  if (String(post.author) !== req.user.id) {
    throw new ApiError(403, 'You can only edit your own posts');
  }

  if (req.body.text !== undefined) post.text = req.body.text;
  if (req.file) {
    deleteFileIfLocal(post.imageUrl);
    post.imageUrl = `/uploads/posts/${req.file.filename}`;
  }

  await post.save();
  await post.populate('author', 'username avatarUrl');
  const [postWithLikeStatus] = await attachLikedByMe([post], req.user);
  res.json({ success: true, post: postWithLikeStatus });
});

// @route  DELETE /api/posts/:id
// @access Private (author only)
const deletePost = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post) throw new ApiError(404, 'Post not found');
  if (String(post.author) !== req.user.id) {
    throw new ApiError(403, 'You can only delete your own posts');
  }

  deleteFileIfLocal(post.imageUrl);

  await Promise.all([
    Comment.deleteMany({ post: post._id }),
    Like.deleteMany({ post: post._id }),
    post.deleteOne(),
  ]);

  res.json({ success: true, message: 'Post deleted' });
});

module.exports = { getFeed, getPost, createPost, updatePost, deletePost };
