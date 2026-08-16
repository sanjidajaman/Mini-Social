// Applied to every schema so that both explicit doc.toObject() calls and
// implicit JSON.stringify (e.g. res.json()) produce the same clean shape:
// `id` instead of `_id`, no `__v`. Mongoose applies each populated
// sub-document's own schema options too, so a populated `post.author`
// gets this same treatment automatically - no per-controller cleanup needed.
const idTransform = {
  virtuals: true,
  transform: (doc, ret) => {
    delete ret._id;
    delete ret.__v;
    return ret;
  },
};

module.exports = { toJSON: idTransform, toObject: idTransform };
