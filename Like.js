const mongoose = require('mongoose');
const { toJSON, toObject } = require('../utils/schemaOptions');

const LikeSchema = new mongoose.Schema(
  {
    post: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Post',
      required: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true, toJSON, toObject }
);

// A user can only like a given post once
LikeSchema.index({ post: 1, user: 1 }, { unique: true });

module.exports = mongoose.model('Like', LikeSchema);
