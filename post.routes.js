const express = require('express');
const { body } = require('express-validator');
const { getFeed, getPost, createPost, updatePost, deletePost } = require('../controllers/post.controller');
const { likePost, unlikePost, getLikes } = require('../controllers/like.controller');
const { getComments, addComment } = require('../controllers/comment.controller');
const { protect, optionalAuth } = require('../middleware/auth.middleware');
const { uploadPostImage } = require('../middleware/upload.middleware');
const validate = require('../middleware/validate.middleware');

const router = express.Router();

const postTextValidation = [
  body('text')
    .trim()
    .notEmpty()
    .withMessage('Post text is required')
    .isLength({ max: 2000 })
    .withMessage('Post cannot exceed 2000 characters'),
];

const commentTextValidation = [
  body('text')
    .trim()
    .notEmpty()
    .withMessage('Comment text is required')
    .isLength({ max: 500 })
    .withMessage('Comment cannot exceed 500 characters'),
];

// NOTE: '/feed' is registered before '/:id' so Express doesn't try to
// treat "feed" as a post id.
router.get('/feed', protect, getFeed);

router.post('/', protect, uploadPostImage.single('image'), postTextValidation, validate, createPost);

router.get('/:id', optionalAuth, getPost);
router.put('/:id', protect, uploadPostImage.single('image'), postTextValidation, validate, updatePost);
router.delete('/:id', protect, deletePost);

router.post('/:id/like', protect, likePost);
router.delete('/:id/like', protect, unlikePost);
router.get('/:id/likes', getLikes);

router.get('/:id/comments', getComments);
router.post('/:id/comments', protect, commentTextValidation, validate, addComment);

module.exports = router;
