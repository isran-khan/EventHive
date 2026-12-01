# EventHive API: Event & Ticket Booking Platform

A modular backend for managing community events and ticket reservations with seat-count inventory and role-based access (attendee / organizer).

## Links

| | |
| --- | --- |
| Live API | https://eventhive-tawny.vercel.app/ |
| GitHub | | GitHub | https://github.com/isran-khan/EventHive ||
| Interview video | https://drive.google.com/drive/folders/1CiIFNZClKGj88XjTd0TGltzINXcizcLQ?usp=sharing |

## Tech Stack

- Node.js 24 (LTS) and TypeScript (strict mode)
- Express 5 with a feature-based layered structure (route → controller → service)
- PostgreSQL (Neon) using the native `pg` Pool, raw parameterized SQL, no ORM
- `bcrypt` for password hashing, `jsonwebtoken` for JWT
- `zod` for request validation
- Centralized error handling with a custom `AppError` class

## Features

- Signup and login with JWT authentication
- Two roles: `attendee` and `organizer`
- Organizers create, update and delete their own events
- Anyone can browse and search events
- Ticket booking with automatic seat validation and price calculation
- Booking cancellation that returns seats to the event
- Seat counts stay correct under concurrent requests (row locking inside transactions)

## Project Structure

```
src/
├── app.ts
├── server.ts
├── config/        # env config and database pool
├── middleware/    # auth, validate, global error handler, Request type
├── modules/
│   ├── auth/
│   ├── event/
│   └── booking/
├── types/
└── utils/         # AppError, sendResponse, parseId, withTransaction
```

## Setup

Requires Node.js 22 or 24 and a PostgreSQL database.

```bash
git clone badsha-11/eventhive-api.git ও cd eventhive-api
cd eventhive-api
npm install
cp .env.example .env     # then fill in the values
npm run dev
```

Tables are created automatically when the server starts.

### Environment variables

```
DATABASE_URL=postgresql://USER:PASSWORD@HOST/DBNAME?sslmode=verify-full
JWT_SECRET=replace_with_a_long_random_string
JWT_EXPIRES_IN=7d
PORT=5000
```

### Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start in development with auto-restart |
| `npm run build` | Compile TypeScript to `dist/` |
| `npm start` | Run the compiled build |
| `npm run typecheck` | Type-check without emitting files |

## Authentication

Protected endpoints need a token in the `Authorization` header. Both formats work:

```
Authorization: Bearer <JWT_TOKEN>
Authorization: <JWT_TOKEN>
```

The JWT payload is `{ "id": <user id>, "role": "<role>" }`.

## Response Format

Success:

```json
{ "success": true, "message": "Operation description", "data": {} }
```

Error:

```json
{
  "success": false,
  "message": "Validation Error",
  "errors": [{ "field": "tickets_booked", "message": "Must be at least 1" }]
}
```

`errors` appears only for validation failures.

| Code | Meaning |
| --- | --- |
| 200 / 201 | Success / Created |
| 400 | Validation failure or a business rule failed |
| 401 | Missing, invalid or expired token |
| 403 | Valid token but not allowed |
| 404 | Resource not found |
| 409 | Conflict (duplicate email, booking already cancelled) |
| 500 | Unexpected server error |

## API Endpoints

Base path: `/api/v1`

| # | Method | Path | Access |
| --- | --- | --- | --- |
| 1 | POST | `/auth/signup` | Public |
| 2 | POST | `/auth/login` | Public |
| 3 | POST | `/events` | Organizer |
| 4 | GET | `/events` | Public |
| 5 | GET | `/events/:id` | Public |
| 6 | PATCH | `/events/:id` | Owner organizer |
| 7 | DELETE | `/events/:id` | Owner organizer |
| 8 | POST | `/bookings` | Any logged-in user |
| 9 | GET | `/bookings` | Any logged-in user |
| 10 | PATCH | `/bookings/:id/cancel` | Booking owner |

### 1. Signup

`POST /api/v1/auth/signup`

```json
{
  "name": "Sarah Connor",
  "email": "sarah@eventhive.com",
  "password": "securePassword123",
  "role": "organizer"
}
```

`role` is optional (default `attendee`). Returns **201** with the user (`id`, `name`, `email`, `role`, `created_at`, `updated_at`). Errors: 400, 409.

### 2. Login

`POST /api/v1/auth/login`

```json
{ "email": "sarah@eventhive.com", "password": "securePassword123" }
```

Returns **200** with `data.token` and `data.user` (`id`, `name`, `email`, `role`). Errors: 400, 401.

### 3. Create Event

`POST /api/v1/events` (organizer only)

```json
{
  "title": "TypeScript Advanced Architecture",
  "description": "Deep dive into enterprise TS patterns and modular design.",
  "category": "tech",
  "date": "2026-12-10T10:00:00.000Z",
  "location": "Dhaka Tech Hub",
  "total_seats": 50,
  "price": 1500.0
}
```

Returns **201**. `organizer_id` comes from the token and `available_seats` starts equal to `total_seats`. Errors: 400, 401, 403.

### 4. Get All Events

`GET /api/v1/events` or `GET /api/v1/events?search=TypeScript`

`search` is a case-insensitive partial match on title or description. Results are newest first. An empty result returns **200** with `"data": []`.

### 5. Get Single Event

`GET /api/v1/events/:id`

Returns **200** with the event and an `organizer` object (`id`, `name`, `email`). Errors: 400, 404.

### 6. Update Event

`PATCH /api/v1/events/:id` (the organizer who created it)

Send at least one of: `title`, `description`, `category`, `date`, `location`, `total_seats`, `price`.

```json
{ "title": "TypeScript Masterclass", "total_seats": 60 }
```

When `total_seats` changes, `available_seats = new_total_seats - confirmed tickets sold`. If that would be negative, the request fails with 400. A price change affects only future bookings. Errors: 400, 401, 403, 404.

### 7. Delete Event

`DELETE /api/v1/events/:id` (the organizer who created it)

Returns **200** with `"data": null`. An event with confirmed bookings cannot be deleted (400). Its cancelled bookings are removed with it. Errors: 400, 401, 403, 404.

### 8. Book Tickets

`POST /api/v1/bookings`

```json
{ "event_id": 1, "tickets_booked": 2 }
```

Rules: the event must exist (404), an organizer cannot book their own event (403), the event date must not have passed (400), and enough seats must be available (400). `total_price = price × tickets_booked`, and seats are reduced. Returns **201** with the booking (`status: "confirmed"`).

### 9. Get My Bookings

`GET /api/v1/bookings`

Returns **200** with the logged-in user's bookings, newest first. Each item has `id`, a nested `event` (`id`, `title`, `date`, `location`), `tickets_booked`, `total_price`, `status`, `created_at`.

### 10. Cancel Booking

`PATCH /api/v1/bookings/:id/cancel`

Rules: booking must exist (404) and belong to the caller (403), must not already be cancelled (409), and the event must not have started (400). The status becomes `cancelled` and the tickets go back to the event's `available_seats`.

## Database

Three tables: `users`, `events`, `bookings`. Rules are enforced in the database with `PRIMARY KEY`, `UNIQUE`, `NOT NULL`, `CHECK` and foreign keys. A trigger refreshes `updated_at` on every update. Deleting an event cascades to its bookings.

## Design Notes

- **SQL injection:** every query uses parameters (`$1`, `$2`); user input is never concatenated into SQL.
- **No overselling:** booking, cancelling, updating and deleting run in a transaction that locks the event row (`FOR UPDATE`).
- **Passwords** are hashed with bcrypt (10 salt rounds) and never returned in responses.
- **Errors** go through one global handler; stack traces and SQL errors are never exposed.