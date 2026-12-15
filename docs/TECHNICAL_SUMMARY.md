# Sweety - Technical Summary

Quick-reference overview of the submission. Full setup and details are in the root README.md.

## What it does

Blood glucose tracker where a patient records up to 4 readings/day (Morning / After breakfast / After lunch / After dinner) and views Daily, Month-to-date, and Previous-month reports with highest, lowest, average, and count.

## Stack

- Backend: Node.js, Express, PostgreSQL (pg), bcrypt, jsonwebtoken
- Frontend: React, Vite, axios, react-router-dom
- Tests: Jest, Supertest (real PostgreSQL, no mocks)

## Architecture

Client (React) --axios--> Express API (JWT middleware) --pg--> PostgreSQL

All reading and report queries are scoped to `req.user.id`.

## Key technical decisions

| Decision | Why |
|---|---|
| `reading_date` is PostgreSQL `DATE`, not `TIMESTAMPTZ` | A glucose reading belongs to a calendar day. A timestamp would shift the day boundary under IST (UTC+5:30) and other timezones. |
| PUT validator excludes the current reading (`excludeId`) | Otherwise editing only the glucose value while keeping the same slot would falsely trigger "You already have a ... reading for this date". |
| Previous month is relative to the selected date, not today | Matches the brief's example (selected 15 Oct 2026 -> 1 Sep to 30 Sep 2026). Handles Jan 1 -> Dec of previous year correctly. |
| 4-per-day rule is structurally enforced | 4 slots x `UNIQUE (user_id, reading_date, slot)` means a 5th reading is impossible. The MAX_READINGS message is defense-in-depth. |
| Frontend does not re-implement validation | The React form displays `res.data.error` from the API directly, so the exact brief strings never drift. |

## Validation rules (exact strings)

| Rule | Message |
|---|---|
| Value missing | `Please enter a glucose value.` |
| Value not integer 40-600 | `Value must be between 40 and 600 mg/dl.` |
| Duplicate slot on date | `You already have an {Slot} reading for this date.` |
| 5th reading per day | `You can add only 4 readings per day.` |
| Future date | `Date cannot be in the future.` |

## Tests (17 total, real DB)

| Suite | Coverage |
|---|---|
| `auth.test.js` | Register, login, JWT, user isolation (Alice cannot see Bob's readings or reports) |
| `readings.test.js` | Missing value, range, future date, duplicate slot, PUT self-exclusion |
| `reports.test.js` | Daily, MTD, previous month, Jan 1 -> Dec previous year, average rounding |

Run: `cd server && npm test`

## How to run (see README for full steps)

1. `createdb -U postgres sweety`
2. `psql -U postgres -d sweety -f db/init.sql`
3. `cp .env.example server/.env` (set DB password + JWT secret)
4. `cd server && npm install && npm run seed`
5. Terminal 1: `npm run dev` (backend, :5000)
6. Terminal 2: `cd client && npm install && npm run dev` (frontend, :5173)
7. Login: `demo@sweety.app` / `Demo@1234`

## Demo

Screen recording: https://youtu.be/QQo7z1OYWp0

## What I'd improve with more time

- Frontend tests (React Testing Library) for the form validation flow
- Pagination on `GET /api/readings`
- Recharts line chart for monthly trend
- Docker Compose for one-command local setup
- Refresh token flow and auth rate limiting
