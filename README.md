
# EventHive - Event & Ticket Booking Platform

## Overview

EventHive is a RESTful API for managing events and ticket bookings. It supports user registration, authentication, event management, ticket booking, booking history, and booking cancellation.

## Technology Stack

- Node.js
- TypeScript
- Express.js
- PostgreSQL
- Native PostgreSQL `pg` connection pool
- JSON Web Tokens (JWT)
- bcrypt
- Zod

## Project Structure

```text
src/
├── config/
│   ├── database.ts
│   ├── env.ts
│   ├── schema.sql
│   └── timestamps.sql
├── middleware/
│   ├── app-error.ts
│   ├── auth.ts
│   ├── authorize.ts
│   └── error-handler.ts
├── modules/
│   ├── auth/
│   ├── bookings/
│   └── events/
├── types/
│   └── express.d.ts
├── app.ts
└── server.ts
```

Each feature follows a layered architecture:

- Routes
- Controllers
- Services
- Repositories
- Validation

## Prerequisites

- Node.js 22.x or later
- npm
- PostgreSQL

## Installation and Setup

### 1. Clone the repository

```bash
git clone https://github.com/rdsarah/eventhive-api.git
cd eventhive-api
```

### 2. Install dependencies

```bash
npm install
```

### 3. Create the database

Create a PostgreSQL database named `eventhive`.

### 4. Configure environment variables

Create a `.env` file in the project root using the following template:

```env
PORT=5000
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/eventhive
JWT_SECRET=your_jwt_secret
JWT_EXPIRES_IN=1d
```

Replace the placeholder values with your local PostgreSQL credentials and a secure JWT secret.

### 5. Initialize the database

Execute the SQL files in this order:

1. `src/config/schema.sql`
2. `src/config/timestamps.sql`

### 6. Start the development server

```bash
npm run dev
```

The API will run at:

```text
http://localhost:5000
```

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start development server with automatic restart |
| `npm run build` | Compile TypeScript |
| `npm run start` | Start compiled application |
| `npm run typecheck` | Check TypeScript types without generating files |

## API Documentation

### Base URL

Local:

```text
http://localhost:5000/api/v1
```

Deployed:

```text
https://eventhive-api-au4u.onrender.com/api/v1
```

### Authentication

Protected endpoints require a JWT token.

Include the token in the request header:

```http
Authorization: Bearer YOUR_TOKEN
```

The API also accepts the token directly in the `Authorization` header.

User roles:

- `attendee`
- `organizer`

Organizers can create, update, and delete their own events. Attendees and organizers can book events, subject to the booking rules.

---

## 1. Authentication

### Register a User

**POST** `/auth/signup`

Public endpoint.

Request body:

```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "password123",
  "role": "attendee"
}
```

The `role` field is optional and defaults to `attendee`.

Success response: `201 Created`

```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "id": 1,
    "name": "John Doe",
    "email": "john@example.com",
    "role": "attendee",
    "created_at": "TIMESTAMP",
    "updated_at": "TIMESTAMP"
  }
}
```

Possible errors:

- `400 Bad Request`: Validation failed.
- `409 Conflict`: Email already exists.

### Login

**POST** `/auth/login`

Public endpoint.

Request body:

```json
{
  "email": "john@example.com",
  "password": "password123"
}
```

Success response: `200 OK`

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "JWT_TOKEN",
    "user": {
      "id": 1,
      "name": "John Doe",
      "email": "john@example.com",
      "role": "attendee"
    }
  }
}
```

Possible errors:

- `400 Bad Request`: Validation failed.
- `401 Unauthorized`: Invalid email or password.

---

## 2. Events

### Create an Event

**POST** `/events`

Authentication required. Organizer only.

Request body:

```json
{
  "title": "Technology Conference",
  "description": "A technology conference.",
  "category": "Technology",
  "date": "2027-03-15T10:00:00",
  "location": "Dhaka, Bangladesh",
  "total_seats": 100,
  "price": 500
}
```

The authenticated organizer becomes the event owner. Available seats are initialized to the total number of seats.

Success response: `201 Created`

```json
{
  "success": true,
  "message": "Event created successfully",
  "data": {
    "id": 1,
    "title": "Technology Conference",
    "description": "A technology conference.",
    "category": "Technology",
    "date": "2027-03-15T04:00:00.000Z",
    "location": "Dhaka, Bangladesh",
    "total_seats": 100,
    "available_seats": 100,
    "price": "500.00",
    "organizer_id": 1,
    "created_at": "TIMESTAMP",
    "updated_at": "TIMESTAMP"
  }
}
```

Possible errors:

- `400 Bad Request`: Validation failed.
- `401 Unauthorized`: Authentication required.
- `403 Forbidden`: Organizer role required.

### Get All Events

**GET** `/events`

Public endpoint.

Optional query parameter:

- `search`: Case-insensitive partial search in event titles and descriptions.

Example:

```http
GET /events?search=technology
```

Success response: `200 OK`

```json
{
  "success": true,
  "message": "Events retrieved successfully",
  "data": []
}
```

Events are ordered by creation date, newest first.

### Get Event Details

**GET** `/events/:id`

Public endpoint.

Example:

```http
GET /events/1
```

Success response: `200 OK`

```json
{
  "success": true,
  "message": "Event retrieved successfully",
  "data": {
    "id": 1,
    "title": "Technology Conference",
    "description": "A technology conference.",
    "category": "Technology",
    "date": "2027-03-15T04:00:00.000Z",
    "location": "Dhaka, Bangladesh",
    "total_seats": 100,
    "available_seats": 100,
    "price": "500.00",
    "organizer_id": 1,
    "created_at": "TIMESTAMP",
    "updated_at": "TIMESTAMP",
    "organizer": {
      "id": 1,
      "name": "John Doe",
      "email": "john@example.com"
    }
  }
}
```

Possible errors:

- `400 Bad Request`: Invalid event ID.
- `404 Not Found`: Event not found.

### Update an Event

**PATCH** `/events/:id`

Authentication required. Only the event owner can update it.

Request body: Include only the fields to update.

```json
{
  "title": "Updated Technology Conference",
  "total_seats": 120,
  "price": 600
}
```

At least one valid field must be provided.

When total seats are updated, available seats are recalculated based on confirmed bookings. The new capacity cannot be lower than the number of already booked confirmed tickets.

Success response: `200 OK`

```json
{
  "success": true,
  "message": "Event updated successfully",
  "data": {}
}
```

Possible errors:

- `400 Bad Request`: Invalid input or insufficient capacity.
- `401 Unauthorized`: Authentication required.
- `403 Forbidden`: Not the event owner.
- `404 Not Found`: Event not found.

### Delete an Event

**DELETE** `/events/:id`

Authentication required. Only the event owner can delete it.

Events with confirmed bookings cannot be deleted. Cancelled bookings are deleted through the database cascade rule.

Success response: `200 OK`

```json
{
  "success": true,
  "message": "Event deleted successfully",
  "data": null
}
```

Possible errors:

- `400 Bad Request`: Event has confirmed bookings.
- `401 Unauthorized`: Authentication required.
- `403 Forbidden`: Not the event owner.
- `404 Not Found`: Event not found.

---

## 3. Bookings

### Create a Booking

**POST** `/bookings`

Authentication required. Attendees and organizers can book events, but organizers cannot book their own events.

Request body:

```json
{
  "event_id": 1,
  "tickets_booked": 2
}
```

The total price is calculated using the event price and requested ticket quantity. Available seats are updated within a database transaction.

Success response: `201 Created`

```json
{
  "success": true,
  "message": "Booking created successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "1000.00",
    "status": "confirmed",
    "created_at": "TIMESTAMP",
    "updated_at": "TIMESTAMP"
  }
}
```

Possible errors:

- `400 Bad Request`: Invalid input, event already started, or insufficient seats.
- `401 Unauthorized`: Authentication required.
- `403 Forbidden`: Attempt to book one's own event.
- `404 Not Found`: Event not found.

### Get My Bookings

**GET** `/bookings`

Authentication required.

Returns only the authenticated user's bookings, newest first.

Success response: `200 OK`

```json
{
  "success": true,
  "message": "Bookings retrieved successfully",
  "data": [
    {
      "id": 1,
      "event_id": 1,
      "attendee_id": 2,
      "tickets_booked": 2,
      "total_price": "1000.00",
      "status": "confirmed",
      "created_at": "TIMESTAMP",
      "updated_at": "TIMESTAMP",
      "event": {
        "id": 1,
        "title": "Technology Conference",
        "date": "2027-03-15T04:00:00.000Z",
        "location": "Dhaka, Bangladesh"
      }
    }
  ]
}
```

Possible errors:

- `401 Unauthorized`: Authentication required.

### Cancel a Booking

**PATCH** `/bookings/:id/cancel`

Authentication required. Only the booking owner can cancel it.

Cancellation changes the booking status to `cancelled` and restores the booked seats to the event's available seats.

Bookings cannot be cancelled after the event has started. A booking that has already been cancelled cannot be cancelled again.

Success response: `200 OK`

```json
{
  "success": true,
  "message": "Booking cancelled successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "1000.00",
    "status": "cancelled",
    "created_at": "TIMESTAMP",
    "updated_at": "TIMESTAMP"
  }
}
```

Possible errors:

- `400 Bad Request`: Invalid booking ID or event already started.
- `401 Unauthorized`: Authentication required.
- `403 Forbidden`: Not the booking owner.
- `404 Not Found`: Booking not found.
- `409 Conflict`: Booking already cancelled.

---

## Response and Error Handling

Successful responses use the following structure:

```json
{
  "success": true,
  "message": "Operation successful",
  "data": {}
}
```

Error responses use:

```json
{
  "success": false,
  "message": "Error message",
  "errors": [
    {
      "field": "email",
      "message": "A valid email is required"
    }
  ]
}
```

The `errors` property is included when field-level validation details are available.

HTTP status codes:

| Status | Meaning |
|---|---|
| 200 | Successful operation |
| 201 | Resource created |
| 400 | Validation or business rule failure |
| 401 | Authentication required or invalid |
| 403 | Insufficient permissions |
| 404 | Resource not found |
| 409 | Conflict |
| 500 | Internal server error |

## Security and Data Integrity

- Passwords are hashed using bcrypt.
- Authentication uses JSON Web Tokens.
- Role-based access control protects organizer-only operations.
- Ownership checks protect event and booking operations.
- SQL queries use parameterized statements.
- Database constraints enforce data integrity.
- Transactions protect booking and cancellation operations.
- Event inventory updates use row-level locking.
- Centralized error handling prevents internal error details from being exposed.

## Project Links

- GitHub Repository: https://github.com/rdsarah/eventhive-api
- Live API: https://eventhive-api-au4u.onrender.com
- Interview Video: https://drive.google.com/file/d/1pUXD_xHZDYvsNQG6tBYgQPGMMZz3a7LJ/view?usp=drive_link
