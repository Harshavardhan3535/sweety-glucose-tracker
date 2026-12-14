# Sweety - Blood Glucose Tracker

Sweety is a full-stack blood glucose tracking application that allows users to record up to four glucose readings per day, manage their reading history, and view daily, month-to-date (MTD), and previous-month reports.

Developed as part of the **Kenpath Junior Full Stack Developer assignment**.

**Tech Stack:** React, Vite, Node.js, Express.js, PostgreSQL

---

## Table of Contents

- [Features](#features)
- [Technology Stack](#technology-stack)
- [Getting Started](#getting-started)
- [Demo Account](#demo-account)
- [API Documentation](#api-documentation)
- [Validation Rules](#validation-rules)
- [Technical Decisions and Assumptions](#technical-decisions-and-assumptions)
- [Running Tests](#running-tests)
- [Project Structure](#project-structure)
- [Future Improvements](#future-improvements)

---

## Screenshots

### Login
![Login](docs/screenshots/login.png)

### Register
![Register](docs/screenshots/register.png)

### Dashboard - readings, reports, and slot breakdown
![Dashboard](docs/screenshots/dashboard.png)


## Features

### Authentication
- User registration and login.
- JWT-based authentication.
- Protected API endpoints.
- User-specific reading access.

### Blood Glucose Tracking
- Record up to four readings per day:
  - Morning
  - After breakfast
  - After lunch
  - After dinner
- Add, view, update, and delete glucose readings.
- Validate glucose values and reading dates.
- Prevent duplicate reading slots for the same user and date.

### Reports and Statistics
- Daily glucose reading breakdown.
- Month-to-date (MTD) report.
- Previous-month report.
- Date-based report selection.

### Data Validation
- Glucose values must be integers between 40 and 600 mg/dL.
- Future dates are not accepted.
- Duplicate reading slots are prevented.
- A maximum of four reading slots are supported per day.

---

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, Vite, JavaScript, CSS |
| Backend | Node.js, Express.js |
| Database | PostgreSQL |
| Database Connectivity | node-postgres (`pg`) |
| Authentication | JSON Web Token (JWT) |
| Password Security | bcrypt |
| HTTP Client | Axios |
| Testing | Jest, Supertest |

---

## Getting Started

Follow these instructions to run the application locally.

### 1. Prerequisites

Install the following tools:

- Node.js 18 or later
- PostgreSQL 14 or later
- Git
- npm

### 2. Clone the Repository

```bash
git clone https://github.com/Harshavardhan3535/sweety-glucose-tracker.git

cd sweety-glucose-tracker
```

### 3. Install Dependencies

Install backend dependencies:

```bash
cd server
npm install
```

Install frontend dependencies:

```bash
cd ../client
npm install
```

Return to the project root:

```bash
cd ..
```

### 4. Set Up the PostgreSQL Database

Create the database:

```bash
createdb -U postgres sweety
```

Initialize the database schema:

```bash
psql -U postgres -d sweety -f db/init.sql
```

The initialization script creates the required database tables and constraints.

**Important:** The initialization script uses `DROP TABLE IF EXISTS`. Running it again can delete existing table data before recreating the schema. Do not rerun it against a database containing data you want to preserve.

### 5. Configure Environment Variables

Copy the example environment file:

```bash
cp .env.example server/.env
```

Update `server/.env` with your local configuration:

```env
PORT=5000
DATABASE_URL=postgres://postgres:YOUR_PASSWORD@localhost:5432/sweety
JWT_SECRET=replace_with_a_long_random_string
JWT_EXPIRES_IN=7d
CLIENT_ORIGIN=http://localhost:5173
```

Replace `YOUR_PASSWORD` with your PostgreSQL password and configure a strong, private JWT secret.

Never commit your actual `.env` file or expose database credentials and JWT secrets publicly.

### 6. Seed Demo Data

Navigate to the backend directory:

```bash
cd server
```

Run the seed script:

```bash
npm run seed
```

The seed script creates a demo account:

| Detail | Value |
|---|---|
| Email | `demo@sweety.app` |
| Password | `Demo@1234` |

It also creates 37 sample glucose readings covering the previous month, current month-to-date, and current day.

The seed operation is designed to be safe to rerun without duplicating its demo data.

Return to the project root:

```bash
cd ..
```

### 7. Run the Application

Start the backend and frontend in separate terminals.

**Terminal 1 - Backend**

```bash
cd server
npm run dev
```

Backend URL:

```text
http://localhost:5000
```

**Terminal 2 - Frontend**

```bash
cd client
npm run dev
```

Frontend URL:

```text
http://localhost:5173
```

Open `http://localhost:5173` in your browser and log in using the demo credentials.

---

## Demo Account

Use the following credentials to explore the application:

| Field | Value |
|---|---|
| Email | `demo@sweety.app` |
| Password | `Demo@1234` |

The seeded readings allow you to explore daily, month-to-date, and previous-month reports without manually entering sample data.

---

## API Documentation

All API endpoints are prefixed with `/api`.

### Authentication Endpoints

| Method | Endpoint | Authentication | Description |
|---|---|---|---|
| POST | `/api/auth/register` | Not required | Create a user account |
| POST | `/api/auth/login` | Not required | Authenticate and receive a JWT |

### Reading Endpoints

| Method | Endpoint | Authentication | Description |
|---|---|---|---|
| GET | `/api/readings?date=YYYY-MM-DD` | Bearer token | Retrieve readings, optionally filtered by date |
| POST | `/api/readings` | Bearer token | Add a glucose reading |
| PUT | `/api/readings/:id` | Bearer token | Update a glucose reading |
| DELETE | `/api/readings/:id` | Bearer token | Delete a glucose reading |

### Reports and Health

| Method | Endpoint | Authentication | Description |
|---|---|---|---|
| GET | `/api/reports?date=YYYY-MM-DD` | Bearer token | Retrieve daily, MTD, and previous-month statistics |
| GET | `/api/health` | Not required | Check API health |

### Authentication Header

Protected endpoints require a valid JWT:

```http
Authorization: Bearer <your_jwt_token>
```

The authentication middleware verifies the token and attaches the authenticated user's identity to the request.

Reading and report queries are scoped to the authenticated user's ID. This prevents users from accessing other users' records through the documented API operations.

---

## Validation Rules

The backend validates glucose readings before saving them.

| Validation | API Error Message |
|---|---|
| Missing glucose value | `Please enter a glucose value.` |
| Value is not an integer between 40 and 600 | `Value must be between 40 and 600 mg/dl.` |
| Duplicate slot on the same date | `You already have an {Slot} reading for this date.` |
| More than four readings per day | `You can add only 4 readings per day.` |
| Date is in the future | `Date cannot be in the future.` |

The React form displays validation messages returned by the API through `res.data.error`. This keeps the messages consistent between backend validation and frontend feedback.

---

## Technical Decisions and Assumptions

### 1. Timezone and Date Handling

The `reading_date` field is stored using PostgreSQL's `DATE` type rather than `TIMESTAMPTZ`.

This is intentional because glucose readings are associated with calendar dates. Storing a date-only value avoids unwanted day shifts caused by timezone conversion.

For example, a reading recorded on 15 October should remain associated with 15 October regardless of the timezone used to display it.

The frontend calculates the current date using the browser's local date rather than relying on:

```javascript
new Date().toISOString()
```

The latter produces a UTC date representation, which can differ from the user's local calendar date around midnight.

The backend date validation follows the corresponding date-handling approach.

### 2. Previous-Month Report Calculation

The previous-month report is calculated relative to the selected date, not necessarily the current system date.

For example:

| Selected Date | Previous-Month Range |
|---|---|
| 15 October 2026 | 1 September - 30 September 2026 |
| 1 January 2026 | 1 December - 31 December 2025 |

This approach handles month and year boundaries correctly.

### 3. Four Readings Per Day

The application supports four reading slots:

1. Morning
2. After breakfast
3. After lunch
4. After dinner

The database enforces slot uniqueness using a composite constraint:

```sql
UNIQUE (user_id, reading_date, slot)
```

This prevents the same user from creating duplicate readings for the same slot on a particular date.

The application also includes a validation check for the daily reading limit.

**Implementation detail:** With exactly four valid slots and duplicate-slot validation checked first, a fifth reading using a new slot cannot normally reach the daily-limit validation branch. The limit message is retained as an additional validation safeguard.

### 4. PUT Update Validation - Self-Exclusion

When updating an existing reading, the validator excludes the current reading from duplicate-slot and daily-limit checks.

For example, if a user updates only the glucose value while keeping the same date and slot, the application should not incorrectly report that the slot is already occupied.

The validator uses the current reading's ID (`excludeId`) to distinguish the record being updated from other existing readings.

This behaviour is covered by the reading validation tests.

### 5. Slot Label Grammar

The duplicate-slot error message interpolates the slot label into the API response.

For example:

```text
You already have an After lunch reading for this date.
```

The current implementation uses the same article template for all slot labels, so some combinations may have imperfect grammar. This is a minor UI-message improvement rather than a data-validation issue.

---

## Running Tests

The backend test suite uses Jest and Supertest.

Run the tests from the `server` directory:

```bash
cd server
npm test
```

The project includes 17 tests across three test suites.

| Test Suite | Coverage |
|---|---|
| `auth.test.js` | Registration, login, JWT authentication, and user isolation |
| `readings.test.js` | Missing values, invalid ranges, future dates, duplicate slots, daily limits, and PUT self-exclusion |
| `reports.test.js` | Date calculations for daily, MTD, and previous-month reports, including year boundaries |

### Important Test Setup

The tests use a real PostgreSQL database rather than mocked database calls.

Before running them:

1. Ensure PostgreSQL is running.
2. Create and initialize the database.
3. Configure `server/.env` correctly.
4. Run the test command from the backend directory.

The authentication tests include a user-isolation scenario in which one user must not be able to access another user's readings or reports.

---

## Project Structure

```text
sweety-glucose-tracker/
|
|---- db/
|   `-- init.sql
|
|---- server/
|   |---- index.js
|   |---- db.js
|   |---- validation.js
|   |---- seed.js
|   |
|   |---- middleware/
|   |   `-- auth.js
|   |
|   |---- routes/
|   |   |---- auth.js
|   |   |---- readings.js
|   |   `-- reports.js
|   |
|   `-- tests/
|       |---- setup.js
|       |---- auth.test.js
|       |---- readings.test.js
|       `-- reports.test.js
|
|---- client/
|   `-- src/
|       |---- api.js
|       |---- App.jsx
|       |---- index.css
|       |
|       `-- pages/
|           |---- Login.jsx
|           |---- Register.jsx
|           `-- Dashboard.jsx
|
|---- .env.example
`-- README.md
```

### Key Files

| File | Responsibility |
|---|---|
| `db/init.sql` | Database schema and constraints |
| `server/index.js` | Express application entry point |
| `server/db.js` | PostgreSQL connection pool |
| `server/validation.js` | Centralized validation logic and error messages |
| `server/seed.js` | Demo account and sample reading data |
| `server/middleware/auth.js` | JWT authentication middleware |
| `server/routes/auth.js` | Registration and login routes |
| `server/routes/readings.js` | Reading CRUD operations |
| `server/routes/reports.js` | Daily, MTD, and previous-month reports |
| `client/src/api.js` | Axios configuration and token interceptor |
| `client/src/pages/Dashboard.jsx` | Reading form, readings table, and reports |

---

## Future Improvements

Potential enhancements for future versions include:

- **Frontend testing:** Add React Testing Library tests for form validation and user interactions.
- **Pagination:** Support paginated reading history through query parameters such as `page` and `limit`.
- **Data visualisation:** Add monthly glucose trend charts using Recharts.
- **Docker Compose:** Containerise the application and PostgreSQL database to simplify local setup.
- **Refresh tokens:** Introduce a refresh-token mechanism instead of relying only on a single seven-day JWT.
- **Rate limiting:** Protect authentication endpoints against excessive login and registration requests using `express-rate-limit`.
- **Improved slot labels:** Handle articles such as "a" and "an" correctly in validation messages.

---

## Assignment

**Developed for:** Kenpath Junior Full Stack Developer Assignment

**Repository:** [Sweety - Blood Glucose Tracker](https://github.com/Harshavardhan3535/sweety-glucose-tracker)




## Demo

Screen recording: https://youtu.be/QQo7z1OYWp0
