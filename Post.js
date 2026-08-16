const mongoose = require('mongoose');
const { toJSON, toObject } = require('../utils/schemaOptions');

const PostSchema = new mongoose.Schema(
  {
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    text: {
      type: String,
      required: [true, 'Post text is required'],
      trim: true,
      maxlength: [2000, 'Post cannot exceed 2000 characters'],
    },
    imageUrl: {
      type: String,
      default: '', // e.g. "/uploads/posts/xyz.jpg"
    },
    // Denormalized counters, kept in sync by the like/comment controllers.
    // Avoids an extra count query per post every time a feed is rendered.
    likesCount: {
      type: Number,
      default: 0,
    },
    commentsCount: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true, toJSON, toObject }
);

PostSchema.index({ author: 1, createdAt: -1 });
PostSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Post', PostSchema);
