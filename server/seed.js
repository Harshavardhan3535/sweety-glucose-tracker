require('dotenv').config();
const bcrypt = require('bcrypt');
const { pool } = require('./db');

const DEMO_EMAIL = 'demo@sweety.app';
const DEMO_PASSWORD = 'Demo@1234';
const DEMO_NAME = 'Demo User';

function ymd(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function addDays(d, n) {
  const copy = new Date(d);
  copy.setDate(copy.getDate() + n);
  return copy;
}

function buildReadings() {
  const today = new Date();
  const readings = [];

  // Today — 3 readings (morning, after_breakfast, after_lunch)
  readings.push([ymd(today), 'morning', 108]);
  readings.push([ymd(today), 'after_breakfast', 142]);
  readings.push([ymd(today), 'after_lunch', 156]);

  // Earlier this month — every 2 days, up to 3 slots
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  for (let d = new Date(monthStart); d < today; d = addDays(d, 2)) {
    readings.push([ymd(d), 'morning', 95 + ((d.getDate() * 3) % 25)]);
    readings.push([ymd(d), 'after_lunch', 130 + ((d.getDate() * 5) % 30)]);
    if (d.getDate() % 3 === 0) {
      readings.push([ymd(d), 'after_dinner', 145 + ((d.getDate() * 7) % 20)]);
    }
  }

  // Previous month — every 3 days
  const prevMonthStart = new Date(today.getFullYear(), today.getMonth() - 1, 1);
  const prevMonthEnd = new Date(today.getFullYear(), today.getMonth(), 0);
  for (let d = new Date(prevMonthStart); d <= prevMonthEnd; d = addDays(d, 3)) {
    readings.push([ymd(d), 'morning', 98 + ((d.getDate() * 2) % 20)]);
    readings.push([ymd(d), 'after_lunch', 125 + ((d.getDate() * 4) % 35)]);
  }

  return readings;
}

async function main() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Remove existing demo user + readings (cascade deletes readings)
    await client.query('DELETE FROM users WHERE email = $1', [DEMO_EMAIL]);

    const hash = await bcrypt.hash(DEMO_PASSWORD, 10);
    const userRes = await client.query(
      'INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id',
      [DEMO_NAME, DEMO_EMAIL, hash]
    );
    const userId = userRes.rows[0].id;

    const readings = buildReadings();
    // Ensure we don't violate UNIQUE(user_id, reading_date, slot)
    const seen = new Set();
    let inserted = 0;
    for (const [date, slot, value] of readings) {
      const key = `${date}|${slot}`;
      if (seen.has(key)) continue;
      seen.add(key);
      await client.query(
        'INSERT INTO readings (user_id, reading_date, slot, value) VALUES ($1, $2, $3, $4)',
        [userId, date, slot, value]
      );
      inserted += 1;
    }

    await client.query('COMMIT');
    console.log(`Seeded user: ${DEMO_EMAIL} / ${DEMO_PASSWORD} (id ${userId})`);
    console.log(`Inserted ${inserted} readings spanning previous month, current month, and today.`);
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Seed failed:', err);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

main();
