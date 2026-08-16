const express = require('express');
const { body } = require('express-validator');
const { getProfile, updateProfile, uploadAvatar, getUserPosts } = require('../controllers/user.controller');
const { followUser, unfollowUser, getFollowers, getFollowing } = require('../controllers/follow.controller');
const { protect, optionalAuth } = require('../middleware/auth.middleware');
const { uploadAvatar: uploadAvatarMiddleware } = require('../middleware/upload.middleware');
const validate = require('../middleware/validate.middleware');

const router = express.Router();

// NOTE: static routes ('/me', '/me/avatar') are registered before the
// dynamic '/:username' routes so they can never be shadowed by it.

router.put(
  '/me',
  protect,
  [
    body('bio').optional().isLength({ max: 160 }).withMessage('Bio cannot exceed 160 characters'),
    body('username')
      .optional()
      .trim()
      .isLength({ min: 3, max: 20 })
      .withMessage('Username must be 3-20 characters')
      .matches(/^[a-zA-Z0-9_]+$/)
      .withMessage('Username can only contain letters, numbers, and underscores'),
  ],
  validate,
  updateProfile
);

router.post('/me/avatar', protect, uploadAvatarMiddleware.single('avatar'), uploadAvatar);

router.get('/:username', optionalAuth, getProfile);
router.get('/:username/posts', optionalAuth, getUserPosts);
router.get('/:username/followers', getFollowers);
router.get('/:username/following', getFollowing);
router.post('/:username/follow', protect, followUser);
router.delete('/:username/follow', protect, unfollowUser);

module.exports = router;
