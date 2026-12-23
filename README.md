# EventHive API

A backend API for managing community events, ticket bookings with seat inventory, and role-based event organization.

Built with Node.js, TypeScript, Express 5 and PostgreSQL (native `pg` driver, raw parameterized SQL — no ORM).

## Live Deployment

https://eventhive-api-topaz.vercel.app

## Interview Video

https://drive.google.com/drive/folders/15FRpJoL9I0MiIA9Qx-nRFvys4UyHnbZc?usp=drive_link

## Tech Stack

- Node.js 22+ / TypeScript (strict mode)
- Express 5
- PostgreSQL (NeonDB) with `pg` Pool
- bcrypt for password hashing
- jsonwebtoken for authentication
- Zod for request validation
- tsup for building

## Project Structure

```
src/
├── app.ts                  Express app, routes, error handlers
├── server.ts               Starts the server after DB connection
├── config/
│   ├── db.ts               PostgreSQL connection pool
│   └── env.ts              Environment variable loader
├── middleware/
│   ├── auth.middleware.ts  JWT verification and role check
│   ├── error.middleware.ts Centralized error handling
│   └── validate.middleware.ts  Zod validation
├── modules/
│   ├── auth/               Signup, login
│   ├── event/              Event CRUD
│   └── booking/            Booking create, list, cancel
├── types/
│   └── express.d.ts        Request.user type
└── utils/
    └── AppError.ts         Custom error class
```

## Setup

1. Clone the repository

```bash
git clone https://github.com/mofidulm09-boop/eventhive-api.git
cd eventhive-api
```

2. Install dependencies

```bash
npm install
```

3. Create a `.env` file (see `.env.example`)

```
DATABASE_URL=your_postgres_connection_string
JWT_SECRET=your_secret
JWT_EXPIRES_IN=7d
PORT=5000
```

4. Create the database tables by running `sql/schema.sql` in your PostgreSQL client

5. Start the development server

```bash
npm run dev
```

## Database Schema

**users** — id, name, email (unique), password (hashed), role (attendee | organizer), created_at, updated_at

**events** — id, title, description, category, date, location, total_seats, available_seats, price, organizer_id (FK users), created_at, updated_at

**bookings** — id, event_id (FK events, cascade delete), attendee_id (FK users), tickets_booked, total_price, status (confirmed | cancelled), created_at, updated_at

## Authentication

Protected endpoints require a JWT in the `Authorization` header. Both formats are accepted:

```
Authorization: Bearer <token>
Authorization: <token>
```

JWT payload: `{ "id": <user id>, "role": "<role>" }`

## API Endpoints

Base URL: `/api/v1`

### Auth

#### POST /api/v1/auth/signup
Public. `role` is optional and defaults to `attendee`.

Request:
```json
{
  "name": "Sarah Connor",
  "email": "sarah@eventhive.com",
  "password": "securePassword123",
  "role": "organizer"
}
```

Response `201`:
```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "id": 1,
    "name": "Sarah Connor",
    "email": "sarah@eventhive.com",
    "role": "organizer",
    "created_at": "2026-12-22T09:00:00.000Z",
    "updated_at": "2026-12-22T09:00:00.000Z"
  }
}
```

Errors: `400` validation · `409` email already registered

#### POST /api/v1/auth/login
Public.

Request:
```json
{
  "email": "sarah@eventhive.com",
  "password": "securePassword123"
}
```

Response `200`:
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "eyJhbGciOi...",
    "user": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com",
      "role": "organizer"
    }
  }
}
```

Errors: `400` validation · `401` invalid email or password

### Events

#### POST /api/v1/events
Protected — organizer only. `organizer_id` is taken from the token.

Request:
```json
{
  "title": "TypeScript Advanced Architecture",
  "description": "Deep dive into enterprise TS patterns.",
  "category": "tech",
  "date": "2027-02-10T10:00:00.000Z",
  "location": "Dhaka Tech Hub",
  "total_seats": 50,
  "price": 1500.00
}
```

Response `201` — `available_seats` is initialized to `total_seats`.

Errors: `400` · `401` · `403` not an organizer

#### GET /api/v1/events
Public. Optional `?search=` performs a case-insensitive partial match (ILIKE) on title or description. Results are ordered by `created_at` descending. An empty result returns `200` with `"data": []`.

#### GET /api/v1/events/:id
Public. Returns the event with a nested `organizer` object (id, name, email).

Errors: `400` invalid id · `404` not found

#### PATCH /api/v1/events/:id
Protected — the organizer who created the event. At least one field required.

Updatable: title, description, category, date, location, total_seats, price

Request:
```json
{
  "title": "TypeScript Masterclass",
  "total_seats": 60
}
```

Seat rule: when `total_seats` changes, `available_seats` is recalculated as `new_total_seats - confirmed tickets sold`. If the result would be negative, the request is rejected with `400`.

Errors: `400` · `401` · `403` not the owner · `404`

#### DELETE /api/v1/events/:id
Protected — the organizer who created the event. An event with confirmed bookings cannot be deleted. Cancelled bookings are removed with the event (cascade).

Response `200`:
```json
{
  "success": true,
  "message": "Event deleted successfully",
  "data": null
}
```

Errors: `400` has confirmed bookings · `401` · `403` · `404`

### Bookings

#### POST /api/v1/bookings
Protected — any authenticated user. Organizers cannot book their own events.

Request:
```json
{
  "event_id": 1,
  "tickets_booked": 2
}
```

Response `201` — `total_price` is calculated as `event.price * tickets_booked`, and `available_seats` on the event is decremented. The whole operation runs inside a database transaction.

Errors: `400` insufficient seats / event already passed · `401` · `403` organizer booking own event · `404` event not found

#### GET /api/v1/bookings
Protected. Returns only the caller's bookings, newest first, each with a nested `event` object (id, title, date, location).

#### PATCH /api/v1/bookings/:id/cancel
Protected — the user who owns the booking. Sets status to `cancelled` and returns the seats to the event.

Errors: `400` invalid id / event already passed · `401` · `403` belongs to another user · `404` · `409` already cancelled

## Response Format

Success:
```json
{
  "success": true,
  "message": "Operation description",
  "data": {}
}
```

Error:
```json
{
  "success": false,
  "message": "Validation Error",
  "errors": [{ "field": "tickets_booked", "message": "Must be at least 1" }]
}
```

## Status Codes

| Code | Meaning |
|---|---|
| 200 | Successful GET, PATCH, DELETE |
| 201 | Resource created |
| 400 | Validation failure, insufficient seats, event passed, invalid seat adjustment, deletion blocked |
| 401 | Missing, expired or invalid token |
| 403 | Valid token but insufficient permission |
| 404 | Resource not found |
| 409 | Duplicate email or conflicting state |
| 500 | Unexpected server error |

## Security

- Passwords hashed with bcrypt (10 salt rounds)
- All queries use parameterized placeholders (`$1`, `$2`) — no string concatenation
- Database constraints (CHECK, UNIQUE, NOT NULL, foreign keys) enforce integrity at the database level
- Stack traces and raw SQL errors are never exposed in responses

## Scripts

```bash
npm run dev     # development with hot reload
npm run build   # build to dist/
npm start       # run the built server
```

