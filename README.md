# Mini Social

A small full-stack social feed: sign up, post text/photos, like, comment, and follow
people. Built with a vanilla JS single-page frontend and an Express + MongoDB REST API.

## Features

- **Auth** - signup/login/logout with bcrypt-hashed passwords, JWT stored in an httpOnly cookie
- **Profiles** - username, bio, avatar upload, editable by the owner, publicly viewable by anyone
- **Posts** - create/edit/delete text posts with an optional photo
- **Comments** - add/delete comments on any post
- **Likes** - like/unlike a post
- **Follow system** - follow/unfollow users; a home feed of people you follow, falling back to
  a global feed until you follow someone

## Tech stack

| Layer | Choice |
|---|---|
| Frontend | HTML, CSS, vanilla JavaScript (ES modules), client-side routing - no build step |
| Backend | Node.js, Express |
| Database | MongoDB + Mongoose |
| Auth | JWT in an httpOnly cookie |
| File uploads | Multer (local disk storage) |

## Project structure

```
mini-social/
├── client/                  # static frontend, served by Express
│   ├── index.html           # single shell page - all routes render into #app
│   ├── css/style.css
│   ├── assets/
│   └── js/
│       ├── api.js           # fetch wrapper (JSON + FormData, credentials included)
│       ├── state.js         # tiny global store (current user)
│       ├── router.js        # History API client-side router
│       ├── utils.js         # HTML-escaping + relative time helpers
│       ├── main.js          # entry point - registers routes, checks session
│       ├── components/      # navbar, post card, toast
│       └── views/           # login, signup, feed, profile, single post
│
├── server/
│   ├── models/               # User, Post, Comment, Like, Follow (Mongoose schemas)
│   ├── controllers/          # request handlers
│   ├── routes/                # Express routers
│   ├── middleware/           # auth (JWT), error handling, upload (Multer), validation
│   ├── utils/                 # ApiError, asyncHandler, pagination, shared helpers
│   ├── config/db.js           # Mongoose connection
│   ├── uploads/                # user-uploaded avatar/post images (gitignored)
│   ├── server.js               # app entry point
│   └── .env.example
│
└── README.md
```

The frontend and backend are served from the **same Express server and origin**, so there's
no CORS setup to worry about and the httpOnly auth cookie works without extra configuration.

## Prerequisites

- [Node.js](https://nodejs.org/) 18 or later
- A MongoDB database - either:
  - a local install ([MongoDB Community Server](https://www.mongodb.com/try/download/community)), or
  - a free [MongoDB Atlas](https://www.mongodb.com/cloud/atlas/register) cluster (get a connection string from there)

## Setup

1. **Install dependencies**

   ```bash
   cd server
   npm install
   ```

2. **Configure environment variables**

   ```bash
   cp .env.example .env
   ```

   Then edit `server/.env`:

   ```
   PORT=5000
   MONGO_URI=mongodb://localhost:27017/mini-social
   JWT_SECRET=some-long-random-string
   JWT_EXPIRES_IN=7d
   NODE_ENV=development
   ```

   Generate a strong `JWT_SECRET` with:

   ```bash
   node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
   ```

   If you're using Atlas, `MONGO_URI` looks like
   `mongodb+srv://<user>:<password>@<cluster-url>/mini-social`.

3. **Make sure MongoDB is running** (skip this if you're using Atlas)

   ```bash
   mongod
   ```

## Run

From the `server/` directory:

```bash
npm run dev     # nodemon, auto-restarts on changes
# or
npm start       # plain node
```

Then open **http://localhost:5000** - that's it, frontend and API are both served from
there. Create an account, and you'll land on your (empty) feed.

## API reference

All routes are prefixed with `/api`. Protected routes require the auth cookie (set
automatically by the browser after login/signup - nothing to add manually).

### Auth
| Method | Route | Auth | Description |
|---|---|---|---|
| POST | `/auth/signup` | - | Create an account, logs you in |
| POST | `/auth/login` | - | `{ identifier, password }` - identifier is username or email |
| POST | `/auth/logout` | - | Clears the auth cookie |
| GET | `/auth/me` | required | Current logged-in user |

### Users
| Method | Route | Auth | Description |
|---|---|---|---|
| GET | `/users/:username` | optional | Public profile + counts |
| PUT | `/users/me` | required | Update `bio` and/or `username` |
| POST | `/users/me/avatar` | required | Upload avatar (`multipart/form-data`, field `avatar`) |
| GET | `/users/:username/posts` | optional | That user's posts, paginated |
| POST | `/users/:username/follow` | required | Follow a user |
| DELETE | `/users/:username/follow` | required | Unfollow a user |
| GET | `/users/:username/followers` | - | List of followers |
| GET | `/users/:username/following` | - | List of who they follow |

### Posts
| Method | Route | Auth | Description |
|---|---|---|---|
| GET | `/posts/feed` | required | Posts from people you follow (+ your own); falls back to everyone's posts if you follow no one |
| GET | `/posts/:id` | optional | Single post |
| POST | `/posts` | required | Create a post (`multipart/form-data`: `text`, optional `image`) |
| PUT | `/posts/:id` | required, author only | Edit text and/or replace the image |
| DELETE | `/posts/:id` | required, author only | Delete a post (cascades to its comments and likes) |

### Likes
| Method | Route | Auth | Description |
|---|---|---|---|
| POST | `/posts/:id/like` | required | Like a post |
| DELETE | `/posts/:id/like` | required | Unlike a post |
| GET | `/posts/:id/likes` | - | Users who liked the post |

### Comments
| Method | Route | Auth | Description |
|---|---|---|---|
| GET | `/posts/:id/comments` | - | List comments on a post |
| POST | `/posts/:id/comments` | required | Add a comment |
| DELETE | `/comments/:id` | required, author only | Delete a comment |

Every error response has the shape `{ "success": false, "message": "...", "errors": [...] }`
(the `errors` array is only present for field-level validation failures).

## Design notes

- **Why JWT in an httpOnly cookie, not localStorage:** it's inaccessible to JavaScript,
  which closes off a whole class of XSS-driven token theft. The browser attaches it
  automatically, so the frontend never has to think about it.
- **Why one server for both client and API:** avoids CORS configuration entirely, and
  keeps cookie handling simple since everything is same-origin.
- **Denormalized counters:** `Post.likesCount` / `Post.commentsCount` are updated in place
  rather than computed with a `COUNT` query per post on every feed load.
- **Client-side routing:** the frontend is a single `index.html`; `server.js` serves it for
  any non-API route so deep links (e.g. `/profile/alice`) work on a hard refresh too.

## Known limitations / possible extensions

- No pagination UI beyond a "Load more" button (no infinite scroll)
- No password reset / email verification flow
- No rate limiting - would be worth adding (e.g. `express-rate-limit`) before any public deployment
- Avatars/post images are stored on local disk - fine for one server, but you'd want
  object storage (S3, Cloudinary, etc.) behind a load balancer or multi-instance deployment
- No automated test suite is included. The API was manually smoke-tested (route wiring,
  validation, auth-gating, error formatting) and the frontend was verified in a headless DOM
  environment (routing, rendering, XSS-escaping, and the like/follow/comment interactions),
  but there's no `npm test` here - adding Jest + Supertest (backend) and Playwright (end-to-end)
  would be the natural next step for a real production project.
