const multer = require('multer');
const path = require('path');
const fs = require('fs');
const ApiError = require('../utils/ApiError');

const ensureDir = (dir) => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
};

const makeStorage = (subfolder) => {
  const dest = path.join(__dirname, '..', 'uploads', subfolder);
  ensureDir(dest);
  return multer.diskStorage({
    destination: (req, file, cb) => cb(null, dest),
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      const uniqueName = `${req.user ? req.user.id : 'anon'}-${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
      cb(null, uniqueName);
    },
  });
};

const imageFileFilter = (req, file, cb) => {
  const allowedExt = /jpeg|jpg|png|gif|webp/;
  const extOk = allowedExt.test(path.extname(file.originalname).toLowerCase());
  const mimeOk = /^image\/(jpeg|png|gif|webp)$/.test(file.mimetype);
  if (extOk && mimeOk) return cb(null, true);
  cb(new ApiError(400, 'Only image files (jpg, png, gif, webp) are allowed'));
};

const uploadAvatar = multer({
  storage: makeStorage('avatars'),
  limits: { fileSize: 2 * 1024 * 1024 }, // 2MB
  fileFilter: imageFileFilter,
});

const uploadPostImage = multer({
  storage: makeStorage('posts'),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: imageFileFilter,
});

module.exports = { uploadAvatar, uploadPostImage };
