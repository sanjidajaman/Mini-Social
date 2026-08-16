const Comment = require('../models/Comment');
const Post = require('../models/Post');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const { getPagination } = require('../utils/pagination');

// @route  GET /api/posts/:id/comments
// @access Public
const getComments = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post) throw new ApiError(404, 'Post not found');

  const { page, limit, skip } = getPagination(req.query, 20, 100);

  const comments = await Comment.find({ post: post._id })
    .sort({ createdAt: 1 })
    .skip(skip)
    .limit(limit)
    .populate('author', 'username avatarUrl');

  res.json({ success: true, comments, page, limit });
});

// @route  POST /api/posts/:id/comments
// @access Private
const addComment = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post) throw new ApiError(404, 'Post not found');

  const comment = await Comment.create({
    post: post._id,
    author: req.user.id,
    text: req.body.text,
  });
  await comment.populate('author', 'username avatarUrl');

  post.commentsCount += 1;
  await post.save();

  res.status(201).json({ success: true, comment });
});

// @route  DELETE /api/comments/:id
// @access Private (author only)
const deleteComment = asyncHandler(async (req, res) => {
  const comment = await Comment.findById(req.params.id);
  if (!comment) throw new ApiError(404, 'Comment not found');
  if (String(comment.author) !== req.user.id) {
    throw new ApiError(403, 'You can only delete your own comments');
  }

  await comment.deleteOne();
  await Post.findByIdAndUpdate(comment.post, { $inc: { commentsCount: -1 } });

  res.json({ success: true, message: 'Comment deleted' });
});

module.exports = { getComments, addComment, deleteComment };
