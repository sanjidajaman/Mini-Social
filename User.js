const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { toJSON, toObject } = require('../utils/schemaOptions');

const UserSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: [true, 'Username is required'],
      unique: true,
      trim: true,
      minlength: [3, 'Username must be at least 3 characters'],
      maxlength: [20, 'Username cannot exceed 20 characters'],
      match: [/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, and underscores'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      trim: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
      select: false, // never returned by default - kept private even from the owner's own profile view
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false, // never returned by default on find/query
    },
    bio: {
      type: String,
      maxlength: [160, 'Bio cannot exceed 160 characters'],
      default: '',
    },
    avatarUrl: {
      type: String,
      default: '', // e.g. "/uploads/avatars/xyz.jpg"
    },
  },
  { timestamps: true, toJSON, toObject }
);

// Hash the password whenever it's set or changed
UserSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

UserSchema.methods.comparePassword = function comparePassword(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// Password (select: false) and email (select: false) are never fetched by
// default, and the id-transform above strips _id/__v - so any User document
// returned via res.json(user) or user.toObject() is already safe to send
// to a client, with no separate "public" serializer needed.

module.exports = mongoose.model('User', UserSchema);
