# Basera: Student Hostel Marketplace (MERN)

Basera helps students and job-holders in Lahore find verified hostels near their university, and gives hostel owners one place to list hostels, publish announcements and answer booking requests.

This final version merges the three earlier prototypes into one full-stack MERN application:

| Earlier version | What was kept |
|---|---|
| `basera-simple` (login, roles, favourites, bookings, owner dashboard) | The whole product flow, the hostel data and photos, the design language (Manrope, black/white with a blue accent), the phone-number format and the booking rules (one pending request per hostel, beds drop when a request is accepted) |
| `basera-simplified` (area filter, safe rendering, facilities, about/contact, delete booking) | The area filter, About and Contact sections, free-form facilities, booking deletion by the owner, and its habit of never injecting raw user text into the page (React escapes everything) |
| Assignment brief | Express REST API, MongoDB, JWT auth, Student and Owner/Admin dashboards, CRUD, middleware |

Everything that was previously stored in the browser's `localStorage` now lives in MongoDB behind a real API.

## Technology stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite, React Router, Context API, Axios, react-hot-toast, plain CSS |
| Backend | Node.js, Express 5 |
| Database | MongoDB with Mongoose |
| Auth | JWT in an httpOnly cookie, bcrypt password hashing |
| Security | Helmet, CORS allow-list, rate limiting on auth routes, express-validator, NoSQL-injection-safe queries |
| Tests | Node test runner + Supertest (API), Playwright (browser, see Testing) |

## Folder structure

```
basera/
├── server/
│   ├── src/
│   │   ├── config/        env.js (validated settings), db.js (MongoDB connection)
│   │   ├── models/        User, Post, Hostel, Booking, Activity
│   │   ├── controllers/   auth, student, post, hostel, booking, favorite, admin
│   │   ├── routes/        one router per resource + index.js
│   │   ├── middleware/    auth (protect/authorize), logger, validators, errorHandler
│   │   ├── services/      activityService
│   │   ├── utils/         ApiError, asyncHandler, token, query helpers, seed.js
│   │   ├── app.js         Express app (helmet, cors, routes, error handling)
│   │   └── server.js      connects to MongoDB and starts listening
│   ├── tests/api.test.js  23 end-to-end API tests
│   └── .env.example
└── client/
    ├── src/
    │   ├── components/    HostelCard, ProtectedRoute, ui/ (Modal, ConfirmDialog, Pagination, Icon, ...)
    │   ├── layouts/       PublicLayout, DashboardLayout
    │   ├── pages/         Home, HostelDetail, Auth, Account, student/*, admin/*
    │   ├── context/       AuthContext
    │   ├── hooks/         useList, useFetch, useDebounce
    │   ├── services/      api.js (Axios), endpoints.js (every API call)
    │   ├── styles/        global.css
    │   └── utils/         formatting helpers
    └── vite.config.js     dev proxy: /api -> http://localhost:5000
```

## Installation

You need **Node.js 20+** and **MongoDB** (local install, or a free MongoDB Atlas cluster).

```bash
# 1. Install dependencies for both apps
npm run install:all

# 2. Create the server environment file
cp server/.env.example server/.env      # Windows: copy server\.env.example server\.env
#    then open server/.env and set MONGO_URI and JWT_SECRET (see below)

# 3. Load demo data (hostels, posts, demo accounts)
npm run seed

# 4. Run the API (terminal 1)
npm run dev:server        # http://localhost:5000

# 5. Run the website (terminal 2)
npm run dev:client        # http://localhost:5173
```

Open **http://localhost:5173**.

### Demo accounts (created by `npm run seed`, password `basera2026`)

| Role | Email | Username |
|---|---|---|
| Owner/Admin | admin@basera.pk | tariq |
| Student | ali@student.pk | ali |

## Environment variables (`server/.env`)

| Variable | Required | Meaning |
|---|---|---|
| `MONGO_URI` | yes | MongoDB connection string, e.g. `mongodb://127.0.0.1:27017/basera` or your Atlas URI |
| `JWT_SECRET` | yes | Random string (16+ characters) used to sign tokens. Generate: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `PORT` | no | API port, default 5000 |
| `CLIENT_URL` | no | Allowed browser origin(s) for CORS, comma-separated. Default `http://localhost:5173` |
| `JWT_EXPIRES_IN` | no | Token lifetime, default `7d` |
| `COOKIE_SAMESITE` | no | `lax` (default) or `none` when the client and API are on different domains (needs HTTPS) |
| `BCRYPT_ROUNDS` | no | Hashing cost, default 12 |
| `AUTH_RATE_LIMIT_MAX` | no | Login/register attempts per 15 min per IP, default 20 |
| `APP_TIMEZONE` | no | Timezone for the admin dashboard's day chart, default `Asia/Karachi` |

The server refuses to start if `MONGO_URI` or `JWT_SECRET` is missing. No secret is stored in the code or sent to the browser. `client/.env.example` has one optional variable (`VITE_API_URL`) that is only needed if the API is on another domain.

## Database configuration

MongoDB stores five collections, all created by Mongoose models with validation, `required` fields, unique indexes and timestamps:

- **users**: `fullName`, `username` (unique), `email` (unique), `password` (bcrypt hash, never returned), `role` (`student` | `admin`), `status` (`active` | `inactive`), `profile` (phone, university, city, gender, bio), `favorites` (ObjectId references to hostels), reset-token fields.
- **posts**: `title`, `body`, `category`, `author` (reference to a user).
- **hostels**: name, area, university, gender (Boys/Girls/Job-holders), rent, walk minutes, amenities, description, rating, free beds, photos, `owner` (reference to a user). Text index on name/area/university.
- **bookings**: `hostel` and `student` references, move-in date, stay, rent snapshot, `status` (pending/accepted/declined/cancelled). A **unique partial index** guarantees a student has at most one pending request per hostel, even if two requests arrive at the same moment.
- **activities**: a small log ("X published a post") used by the admin dashboard.

`npm run seed` wipes the database and refills it, so only run it on a development database.

**Atlas:** create a free cluster, add a database user, allow your IP, and paste the connection string into `MONGO_URI`.

## Authentication flow

1. **Sign up** (`POST /api/auth/register`): validates the data, rejects duplicate email/username, hashes the password with bcrypt, creates a **student** account. Public sign-up can never create an admin.
2. **Log in** (`POST /api/auth/login`): accepts email *or* username. Wrong credentials always return the same message, so nobody can probe which accounts exist. Deactivated accounts are refused.
3. The server signs a JWT and sends it in an **httpOnly cookie** (`basera_token`). JavaScript cannot read it, so a script injected into the page cannot steal it, and no token is kept in `localStorage`. API tools may also send `Authorization: Bearer <token>`.
4. **Persistence:** when the React app starts it calls `GET /api/auth/me`. If the cookie is valid the user stays logged in after a refresh, otherwise the guest pages show.
5. **Protection:** `ProtectedRoute` guards pages in the browser. The real protection is the `protect` middleware on every private API route, which re-checks the user in the database on each request, so deactivating an account locks it out immediately.
6. **Logout** (`POST /api/auth/logout`) clears the cookie.
7. **Forgot password:** `POST /api/auth/forgot-password` creates a random single-use token (stored only as a SHA-256 hash, valid 30 minutes). There is no mail server in this project, so in development the reset link is returned to the page and printed in the API console; in production it is never returned. `POST /api/auth/reset-password/:token` sets the new password.

## Role-based authorization

Two roles: **student** and **admin** (shown in the UI as "Owner/Admin"). Authorization runs on the server in the `authorize(...roles)` middleware. Hiding a button in the UI is only cosmetic.

| Capability | Guest | Student | Owner/Admin |
|---|---|---|---|
| Browse hostels | yes | yes | yes |
| Save hostels, request / cancel bookings | no | yes (own) | no |
| Read announcements | no | yes | yes |
| View / edit own profile, change password | no | yes | yes |
| View or edit **another** student | no | **403** | yes |
| Change role or status, delete users | no | **403** | yes (not yourself) |
| Create / edit / delete posts and hostels | no | **403** | yes |
| Accept / decline / delete booking requests | no | **403** | yes |
| Dashboard and student management | no | **403** | yes |

Extra rules: students cannot change their own `role` or `status` even if they send those fields; an admin cannot demote, deactivate or delete themselves; the last admin cannot be deleted.

## API documentation

Base URL `http://localhost:5000/api`. Responses are JSON: `{ "success": true, "data": ..., "pagination": {...} }` or `{ "success": false, "message": "...", "errors": [{ "field", "message" }] }`. Lists accept `page`, `limit`, `search`.

**Auth**

| Method | Path | Access | Notes |
|---|---|---|---|
| POST | `/auth/register` | public | `fullName, username, email, password` |
| POST | `/auth/login` | public | `identifier` (email or username), `password` |
| GET | `/auth/me` | logged in | current user |
| POST | `/auth/logout` | public | clears cookie |
| PUT | `/auth/profile` | logged in | edit own profile |
| PUT | `/auth/password` | logged in | `currentPassword, newPassword` |
| POST | `/auth/forgot-password` | public | `identifier` |
| POST | `/auth/reset-password/:token` | public | `password` |

**Students**

| Method | Path | Access |
|---|---|---|
| GET | `/students?search=&status=&sort=&page=` | admin |
| POST | `/students` | admin |
| GET | `/students/:id` | admin, or the student themself |
| PUT | `/students/:id` | admin, or the student themself (no role/status) |
| DELETE | `/students/:id` | admin |

**Posts (MongoDB)**: `GET /posts`, `GET /posts/:id` (logged in); `POST /posts`, `PUT /posts/:id`, `DELETE /posts/:id` (admin). Filters: `search`, `category`.

**Admin**: `GET /admin/dashboard`, `GET /admin/users`, `PUT /admin/users/:id/role`, `PUT /admin/users/:id/status`, `DELETE /admin/users/:id` (all admin).

**Hostels**: `GET /hostels?search=&gender=&area=&maxRent=&sort=` and `GET /hostels/:id` (public); `POST`, `PUT /:id`, `DELETE /:id` (admin).

**Bookings**: `POST /bookings`, `GET /bookings/mine`, `PUT /bookings/:id/cancel` (student); `GET /bookings?status=`, `PUT /bookings/:id/status` (`accepted` | `declined`), `DELETE /bookings/:id` (admin).

**Favourites** (student): `GET /favorites`, `POST /favorites/:hostelId` (toggles).

**Middleware** (in `server/src/middleware`): `auth.js` (JWT verification and role authorization), `logger.js` (method, URL, timestamp, status, size, duration), `validators.js` (request validation), `errorHandler.js` (validation, database, authentication and unknown errors with correct status codes).

## Testing

Server tests start the real Express app against a real MongoDB database called `basera_test` (it is wiped each run):

```bash
npm test          # needs MongoDB running; set MONGO_URI_TEST to use another database
```

The 23 tests cover: registration, duplicate email/username, validation, login by email and username, invalid login, NoSQL-injection attempts, session persistence and logout, forged tokens, forgot/reset password, change password, security headers, student vs admin permissions, privilege-escalation attempts, student management (search, filter, pagination, create, edit, deactivate, delete), role and status management, posts CRUD, hostel CRUD, the full booking flow including bed counts, favourites, cascade deletes, and error responses.

The browser flows were also exercised end to end in Chromium with Playwright against the running app (sign-up, validation messages, refresh persistence, protected routes, booking, every admin CRUD screen, role changes, logout, password reset). The same checklist can be repeated by hand:

1. Sign up a student, refresh the page (still logged in), log out, log in with username.
2. Try `/admin` as a student (redirected) and `/student` logged out (redirected to login).
3. As a student: save a hostel, request a booking, cancel it, edit your profile, change your password.
4. As admin: dashboard stats, student search/edit/deactivate/delete, post create/edit/delete, hostel create/edit/delete, accept and decline requests, change a role.

## Production build

```bash
npm run build                 # builds client/dist
# set NODE_ENV=production in server/.env, then:
npm start                     # Express serves the API and the built website on one port
```

## Deploying (Render + MongoDB Atlas)

1. Push the project to GitHub (`.env` is ignored, so no secrets are uploaded).
2. In Atlas: **Network Access > Add IP Address > Allow access from anywhere**.
3. In Render: **New > Web Service**, connect the repository, and use:
   - Build command: `npm --prefix server install && npm --prefix client install --include=dev && npm --prefix client run build`
   - Start command: `npm start`
4. Add environment variables: `NODE_ENV=production`, `MONGO_URI` (Atlas string ending in `/basera?retryWrites=true&w=majority`), `JWT_SECRET`, and `CLIENT_URL` (your Render address, e.g. `https://basera.onrender.com`).
5. Run `npm run seed` once (locally, with `MONGO_URI` pointing at Atlas) to load demo data. It wipes the database, so do not run it again after real users sign up.
6. Check `https://YOUR-APP.onrender.com/api/health`, then log in with the demo admin and change its password.

On the free plan the service sleeps when idle, so the first visit can take about a minute.

## Notes and limitations

- Hostel photos load from Unsplash and need an internet connection. If a photo fails to load, a neutral placeholder is shown.
- Ratings and review counts on the seeded hostels are sample data (there is no review feature).
- There is no online payment; the booking page shows the amounts due, and the owner confirms the booking.
- Password-reset emails are not sent (no mail server); see Authentication flow, step 7.
- Cookie authentication relies on `SameSite` cookies plus JSON-only requests. If you ever host the client and API on different sites, set `COOKIE_SAMESITE=none`, serve both over HTTPS and add CSRF tokens.
