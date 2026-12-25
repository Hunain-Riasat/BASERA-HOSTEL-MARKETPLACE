# Basera — Student Hostel Marketplace

**Live Website:** https://basera-hostel-marketplace.onrender.com/

**Basera** is a full-stack MERN application that connects students and working professionals with verified hostel accommodation in Lahore. It provides a centralized platform for discovering hostels, managing listings, publishing announcements, and handling booking requests.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, Vite, React Router |
| State Management | Context API |
| Backend | Node.js, Express 5 |
| Database | MongoDB, Mongoose |
| API Communication | Axios, REST API |
| Authentication | JWT, bcrypt, HTTP-only Cookies |
| Security | Helmet, CORS, express-validator, Rate Limiting |
| Styling | CSS, Manrope |
| Testing | Node.js Test Runner, Supertest, Playwright |
| Deployment | Render, MongoDB Atlas |

## Core Features

### Student Dashboard
- Browse and search hostel listings.
- Filter by area, university, gender, and rent.
- View hostel details, facilities, and photographs.
- Save favourite hostels.
- Submit, track, and cancel booking requests.
- Manage personal profiles and passwords.
- Access hostel announcements.

### Owner / Admin Dashboard
- Manage hostel listings (CRUD).
- Manage student accounts and permissions.
- Create, edit, and delete announcements.
- View and process booking requests.
- Accept or decline bookings.
- Monitor dashboard statistics and platform activity.

### Authentication & Security
- JWT authentication with HTTP-only cookies.
- Password hashing using bcrypt.
- Role-based access control.
- Protected frontend routes and backend APIs.
- Request validation and authentication rate limiting.
- Helmet security headers and CORS configuration.
- NoSQL injection protection.

### Booking Management
- One pending request per student per hostel.
- Automatic bed availability updates upon acceptance.
- Booking status tracking.
- Server-side validation and authorization.
- Database-level unique partial indexing.

## Application Architecture

```text
                 BASERA
                   |
          +--------+--------+
          |                 |
      React Client     Express Server
          |                 |
      React Router      REST API
      Context API       Middleware
      Axios                 |
          |                 |
          +--------+--------+
                   |
                MongoDB
                Mongoose
```

## Project Structure

```text
basera/
├── server/
│   ├── src/
│   │   ├── config/
│   │   ├── models/
│   │   ├── controllers/
│   │   ├── routes/
│   │   ├── middleware/
│   │   ├── services/
│   │   ├── utils/
│   │   ├── app.js
│   │   └── server.js
│   └── tests/
│       └── api.test.js
│
├── client/
│   ├── src/
│   │   ├── components/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── services/
│   │   ├── styles/
│   │   └── utils/
│   └── vite.config.js
│
├── package.json
└── README.md
```

## Database Design

MongoDB uses five primary collections:

| Collection | Purpose |
|---|---|
| Users | Authentication, profiles, roles, favourites |
| Hostels | Listings, facilities, rent, availability |
| Bookings | Booking requests and status management |
| Posts | Announcements and updates |
| Activities | Administrative activity logs |

Mongoose provides schema validation, timestamps, references, and database indexes.

## REST API

**Base URL:** `/api`

| Resource | Endpoints |
|---|---|
| Authentication | `/auth/register`, `/auth/login`, `/auth/me`, `/auth/logout` |
| Hostels | `/hostels`, `/hostels/:id` |
| Bookings | `/bookings`, `/bookings/mine`, `/bookings/:id/status` |
| Students | `/students`, `/students/:id` |
| Favourites | `/favorites`, `/favorites/:hostelId` |
| Announcements | `/posts`, `/posts/:id` |
| Administration | `/admin/dashboard`, `/admin/users` |

Supports CRUD operations, filtering, searching, pagination, and role-based authorization.

## Installation & Setup

**Prerequisites:** Node.js 20+, MongoDB, and npm.

**1. Clone the repository**

```bash
git clone https://github.com/Hunain-Riasat/Basera.git
cd Basera
```

**2. Install dependencies**

```bash
npm run install:all
```

**3. Configure environment variables**

Create `server/.env` using `server/.env.example`.

```env
MONGO_URI=mongodb://127.0.0.1:27017/basera
JWT_SECRET=your_secure_random_secret
PORT=5000
CLIENT_URL=http://localhost:5173
JWT_EXPIRES_IN=7d
COOKIE_SAMESITE=lax
```

**4. Seed the database**

```bash
npm run seed
```

**5. Start the backend**

```bash
npm run dev:server
```

**6. Start the frontend**

```bash
npm run dev:client
```

Application: `http://localhost:5173`

## Demo Accounts

| Role | Email | Username | Password |
|---|---|---|---|
| Owner/Admin | admin@basera.pk | tariq | basera2026 |
| Student | ali@student.pk | ali | basera2026 |

## Testing

Backend automated testing:

```bash
npm test
```

Includes 23 API tests covering authentication, authorization, CRUD operations, validation, bookings, favourites, security, and database operations.

Browser workflows were also tested using Playwright with Chromium.

## Production Deployment

- **Hosting:** Render
- **Database:** MongoDB Atlas
- **Frontend:** React production build
- **Backend:** Express serving API and production frontend
- **Deployment:** Single Render Web Service

**Build Command:**

```bash
npm --prefix server install && npm --prefix client install --include=dev && npm --prefix client run build
```

**Start Command:**

```bash
npm start
```

## Design

- Minimal black-and-white interface with blue accents.
- Manrope typography.
- Responsive layouts.
- Reusable React components.
- Dedicated student and administrative dashboards.
- Search, filters, pagination, and notifications.

## Future Enhancements

- Online payment integration.
- Email and SMS notifications.
- Hostel owner verification.
- Student reviews and ratings.
- Interactive maps and location-based discovery.
- Real-time booking notifications.

## Developer

**Muhammad Hunain**

Software Engineering Student | Full-Stack MERN Developer

**Registration:** FA24-BSE-083

**University:** COMSATS University Islamabad, Lahore Campus

- GitHub: https://github.com/Hunain-Riasat
- LinkedIn: https://www.linkedin.com/in/m-hunain-riasat/

---

**Basera — Making student accommodation simpler, smarter, and more accessible.**
