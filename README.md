# VideoTube

VideoTube is a YouTube-style video sharing application. This repository contains an Express 5 REST API and a React, Vite, and TypeScript single-page frontend. The API stores application data in MongoDB through Mongoose, uses JWT-based authentication, and relies on Multer and Cloudinary for media uploads.

## Features

- Account registration, login, logout, token refresh, password changes, and account/profile updates.
- Video discovery with search, sorting, pagination, playback, publishing, metadata editing, and deletion.
- Comments and likes for videos, comments, and tweets.
- Creator channel pages, subscriptions, watch history, and liked videos.
- Playlists with video management.
- Tweets and creator dashboard statistics/video management.
- Responsive frontend with protected application routes and API loading/error states.

## Project layout

```text
Backend/
├── src/
│   ├── app.js                 # Express middleware, CORS, and API mounts
│   ├── index.js               # Environment setup, MongoDB connection, server startup
│   ├── constants.js           # Shared constants (database name)
│   ├── controllers/           # Route handlers and application logic
│   ├── db/                    # Mongoose connection
│   ├── middlewares/           # JWT authentication and Multer configuration
│   ├── models/                # Mongoose schemas
│   ├── routes/                # REST route definitions
│   └── utils/                 # API response/error and Cloudinary helpers
├── frontend/
│   ├── src/
│   │   ├── auth/              # Authentication context
│   │   ├── components/        # Layout and shared UI
│   │   ├── lib/               # Axios client and formatting helpers
│   │   └── pages/             # Auth, browsing, creator, and community pages
│   └── .env.example
├── public/                    # Static assets and Multer temporary directory
├── .env.example
└── package.json
```

## Technology

### Backend

- Node.js ES modules and Express 5
- MongoDB and Mongoose
- JWT (`jsonwebtoken`) and `bcrypt`
- Multer for multipart uploads
- Cloudinary for media storage
- `cors`, `cookie-parser`, and dotenv

### Frontend

- React, TypeScript, and Vite
- React Router
- TanStack Query
- Axios
- Lucide React icons

## Requirements

- Node.js compatible with the installed Vite version (Node 20.19+ or 22.12+).
- MongoDB connection string and a database user with access to the configured database.
- Cloudinary account credentials for upload features.
- npm.

## Configuration

Create a root `.env` based on `.env.example`. Set real values locally; do not commit secrets.

```env
PORT=8000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017
CORS_ORIGIN=http://localhost:5173

ACCESS_TOKEN_SECRET=replace-with-a-long-random-secret
ACCESS_TOKEN_EXPIRY=1d
REFRESH_TOKEN_SECRET=replace-with-another-long-random-secret
REFRESH_TOKEN_EXPIRY=10d

CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret
```

The database name is set to `videotube` in `src/constants.js`; the connection uses `${MONGODB_URI}/videotube`.

Create `frontend/.env` from `frontend/.env.example`:

```env
VITE_API_BASE_URL=http://localhost:8000/api/v1
```

`CORS_ORIGIN` accepts a comma-separated list of exact frontend origins. Credentialed CORS does not allow `*`. For local HTTP development, `NODE_ENV=development` configures auth cookies with `secure: false` and `sameSite: "lax"`. Other environments use secure `SameSite=None` cookies and require HTTPS. Restart the relevant dev server after changing environment variables.

## Installation and startup

Install dependencies separately in the backend and frontend directories:

```bash
# From the repository root
npm install

# Frontend dependencies
cd frontend
npm install
```

Start the backend from the repository root:

```bash
npm run dev
```

Start the frontend in a second terminal:

```bash
cd frontend
npm run dev
```

By default, the API is available at `http://localhost:8000/api/v1` and Vite at `http://localhost:5173`. The backend connects to MongoDB before it begins listening. Cloudinary-dependent functions require valid Cloudinary credentials.

## Scripts

| Directory | Command | Purpose |
|---|---|---|
| Repository root | `npm run dev` | Start backend with nodemon and dotenv preload |
| `frontend/` | `npm run dev` | Start the Vite development server |
| `frontend/` | `npm run build` | Type-check the application and create a Vite production build in `frontend/dist` |
| `frontend/` | `npm run preview` | Preview the production build locally |

There are no test, lint, or format scripts currently defined in the package manifests.

## Authentication and API conventions

All API endpoints are prefixed by `/api/v1`. Protected endpoints accept the access token as an `accessToken` cookie or as `Authorization: Bearer <token>`. Login returns the user and tokens and sets HTTP-only cookies. Refresh accepts the refresh-token cookie or a `refreshToken` in the request body. Logout requires authentication and clears the cookies.

The frontend Axios client uses `VITE_API_BASE_URL`, sends cookies with `withCredentials: true`, and adds an in-memory bearer access token when available. Multipart forms use browser `FormData`; do not manually set the multipart `Content-Type` header because the browser must add the boundary.

Most API responses use an envelope similar to:

```json
{
  "statusCode": 200,
  "data": {},
  "message": "Request completed",
  "success": true
}
```

## API endpoint reference

The route list below follows the Express route files. Unless noted otherwise, endpoints are protected by JWT middleware.

### Health check

| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| GET | `/api/v1/healthcheck` | No | API process health |

### Users

| Method | Endpoint | Auth | Body / files |
|---|---|---|---|
| POST | `/api/v1/users/register` | No | Multipart: `fullName`, `email`, `username`, `password`, required `avatar`, optional `coverImage` |
| POST | `/api/v1/users/login` | No | JSON: `email` or `username`, and `password` |
| POST | `/api/v1/users/logout` | Yes | None |
| POST | `/api/v1/users/refresh-token` | Refresh token | Optional JSON `refreshToken`; refresh cookie is also accepted |
| POST | `/api/v1/users/change-password` | Yes | JSON: `oldPassword`, `newPassword` |
| GET | `/api/v1/users/current-user` | Yes | Current authenticated account |
| PATCH | `/api/v1/users/update-account` | Yes | JSON account fields (`fullName`, `email`) |
| PATCH | `/api/v1/users/avatar` | Yes | Multipart file field `avatar` |
| PATCH | `/api/v1/users/cover-image` | Yes | Multipart file field `coverImage` |
| GET | `/api/v1/users/c/:username` | Yes | Channel profile |
| GET | `/api/v1/users/history` | Yes | Authenticated user's watch history |

### Videos

| Method | Endpoint | Auth | Body / parameters |
|---|---|---|---|
| GET | `/api/v1/videos` | Yes | Query options include pagination, search, sort, and user filter |
| POST | `/api/v1/videos` | Yes | Multipart: `title`, `description`, `videoFile`, `thumbnail` |
| GET | `/api/v1/videos/:videoId` | Yes | Video detail; implementation also records watch history |
| PATCH | `/api/v1/videos/:videoId` | Yes | JSON metadata and/or multipart `thumbnail` |
| DELETE | `/api/v1/videos/:videoId` | Yes | Delete an owned video |
| PATCH | `/api/v1/videos/toggle/publish/:videoId` | Yes | Toggle publish status |

### Comments and likes

| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| GET | `/api/v1/comments/:videoId` | Yes | List comments for a video |
| POST | `/api/v1/comments/:videoId` | Yes | Create comment; JSON `content` |
| PATCH | `/api/v1/comments/c/:commentId` | Yes | Update comment; JSON `content` |
| DELETE | `/api/v1/comments/c/:commentId` | Yes | Delete comment |
| POST | `/api/v1/likes/toggle/v/:videoId` | Yes | Toggle video like |
| POST | `/api/v1/likes/toggle/c/:commentId` | Yes | Toggle comment like |
| POST | `/api/v1/likes/toggle/t/:tweetId` | Yes | Toggle tweet like |
| GET | `/api/v1/likes/videos` | Yes | List videos liked by current user |

### Tweets

| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| POST | `/api/v1/tweets` | Yes | Create tweet; JSON content |
| GET | `/api/v1/tweets/user/:userId` | Yes | List a user's tweets |
| PATCH | `/api/v1/tweets/:tweetId` | Yes | Update owned tweet |
| DELETE | `/api/v1/tweets/:tweetId` | Yes | Delete owned tweet |

### Subscriptions

| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| GET | `/api/v1/subscriptions/c/:channelId` | Yes | List channel subscribers |
| POST | `/api/v1/subscriptions/c/:channelId` | Yes | Toggle subscription |
| GET | `/api/v1/subscriptions/u/:subscriberId` | Yes | List channels followed by user |

### Playlists

| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| POST | `/api/v1/playlist` | Yes | Create playlist |
| GET | `/api/v1/playlist/:playlistId` | Yes | Get playlist |
| PATCH | `/api/v1/playlist/:playlistId` | Yes | Update playlist metadata |
| DELETE | `/api/v1/playlist/:playlistId` | Yes | Delete playlist |
| PATCH | `/api/v1/playlist/add/:videoId/:playlistId` | Yes | Add video |
| PATCH | `/api/v1/playlist/remove/:videoId/:playlistId` | Yes | Remove video |
| GET | `/api/v1/playlist/user/:userId` | Yes | List user's playlists |

### Dashboard

| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| GET | `/api/v1/dashboard/stats` | Yes | Current creator's channel statistics |
| GET | `/api/v1/dashboard/videos` | Yes | Current creator's video list |

## Upload and storage notes

Multer handles multipart fields and stores temporary files under `public/temp`. Cloudinary helpers upload media and support deletion. Registration requires an avatar; cover image is optional. Video upload middleware accepts one `videoFile` and one `thumbnail`. Profile image routes expect the exact field names shown above. Ensure local upload limits and Cloudinary configuration match your deployment needs.

## Frontend routes

| Route | Page |
|---|---|
| `/login`, `/register` | Authentication |
| `/` | Video browsing, search, sorting, and pagination |
| `/watch/:videoId` | Video playback and comments |
| `/channels/:username` | Channel profile, subscriptions, and videos |
| `/dashboard` | Creator statistics and video management |
| `/upload` | Video upload |
| `/history`, `/liked`, `/subscriptions` | Personal video and channel collections |
| `/playlists`, `/playlists/:playlistId` | Playlist management and details |
| `/account` | Account and profile image settings |
| `/tweets` | Community posts |

All application routes other than login and registration are behind the frontend authentication layout. Backend routes also enforce their own middleware; the frontend guard is not a substitute for API authorization.

## Troubleshooting

- **Browser CORS error:** Set `CORS_ORIGIN` to the exact frontend origin, including scheme and port (for example `http://localhost:5173`). Multiple origins may be comma-separated. Restart the backend after changing it.
- **Frontend calls wrong API:** Check `frontend/.env` and restart Vite after changing `VITE_API_BASE_URL`.
- **Login succeeds but cookies do not persist on local HTTP:** Confirm `NODE_ENV=development`, `withCredentials: true`, and browser cookie settings. Production `SameSite=None` cookies require HTTPS and `secure: true`.
- **Backend does not listen:** It connects to MongoDB before calling `listen`; check the MongoDB URI, network access, and credentials without sharing secrets in logs.
- **Media upload fails:** Check required multipart field names, Multer limits, temporary directory permissions, and Cloudinary configuration.
- **Protected API returns 401:** Check that the access token is valid and that the request includes either the bearer header or cookie.

## Security and deployment reminders

- Keep `.env` files and credentials out of version control and logs.
- Use unique, strong JWT secrets and a restricted MongoDB user.
- Serve production frontend and API over HTTPS.
- Configure `CORS_ORIGIN` with trusted origins only.
- Review upload size/type limits and authorization rules before public deployment.

## Current limitations

- Video and comment read endpoints are JWT-protected in the current backend routes.
- No backend automated test, lint, or formatting scripts are defined in the root package manifest.
- Runtime behavior depends on MongoDB and Cloudinary configuration and cannot be guaranteed from source documentation alone.
