# sweety-glucose-tracker
Blood glucose tracker — Node/Express + PostgreSQL + React. Kenpath assignment.

## Seed script

Run `npm run seed` from `server/` (after `npm run db:init` on a fresh DB) to create the demo user:

- Email: demo@sweety.app
- Password: Demo@1234

The seed is idempotent — re-running deletes the previous demo user (cascade removes readings) and re-creates fresh data spanning previous month, current month-to-date, and today.
