require('dotenv').config();
const express = require('express');
const cookieParser = require('cookie-parser');
const morgan = require('morgan');
const path = require('path');

const connectDB = require('./config/db');
const { notFound, errorHandler } = require('./middleware/error.middleware');

const authRoutes = require('./routes/auth.routes');
const userRoutes = require('./routes/user.routes');
const postRoutes = require('./routes/post.routes');
const commentRoutes = require('./routes/comment.routes');

const app = express();

if (require.main === module) {
  // Only connect to Mongo when actually running the server (not when this
  // file is required by a test file that builds its own connection).
  connectDB();
}

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// Serves uploaded avatar/post images, e.g. GET /uploads/avatars/abc.jpg
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.get('/api/health', (req, res) => res.json({ success: true, message: 'API is running' }));

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/comments', commentRoutes);

// Unmatched /api/* routes -> JSON 404 (registered before the frontend
// static/catch-all below, so it takes priority for anything under /api)
app.use('/api', notFound);

// Serve the frontend (HTML/CSS/JS). Real static files (style.css, main.js,
// images) are returned as-is if they exist on disk.
const clientDir = path.join(__dirname, '..', 'client');
app.use(express.static(clientDir));

// SPA fallback: any other GET request (e.g. /profile/alice, /post/123)
// gets index.html, and the client-side router takes it from there. This
// also means a hard refresh on a deep link still works correctly.
app.get('*', (req, res) => {
  res.sendFile(path.join(clientDir, 'index.html'));
});

app.use(errorHandler);

const PORT = process.env.PORT || 5000;

if (require.main === module) {
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
}

module.exports = app;
