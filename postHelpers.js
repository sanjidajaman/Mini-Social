const Like = require('../models/Like');

// Given an array of Post documents (or one wrapped in an array) and the
// currently logged-in user (or null), returns plain objects with an
// `isLikedByMe` boolean attached to each - used by the feed, profile posts,
// and single-post endpoints so the client knows whether to show a filled
// or outlined like button.
const attachLikedByMe = async (posts, currentUser) => {
  const plainPosts = posts.map((p) => (typeof p.toObject === 'function' ? p.toObject() : p));

  if (!currentUser) {
    return plainPosts.map((p) => ({ ...p, isLikedByMe: false }));
  }

  const postIds = plainPosts.map((p) => p._id);
  const likes = await Like.find({ post: { $in: postIds }, user: currentUser.id }).select('post');
  const likedPostIds = new Set(likes.map((l) => String(l.post)));

  return plainPosts.map((p) => ({ ...p, isLikedByMe: likedPostIds.has(String(p._id)) }));
};

module.exports = { attachLikedByMe };
