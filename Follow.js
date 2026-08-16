const mongoose = require('mongoose');
const { toJSON, toObject } = require('../utils/schemaOptions');

const FollowSchema = new mongoose.Schema(
  {
    follower: {
      // the user who is doing the following
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    following: {
      // the user being followed
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true, toJSON, toObject }
);

// A user can only follow another user once
FollowSchema.index({ follower: 1, following: 1 }, { unique: true });

module.exports = mongoose.model('Follow', FollowSchema);
