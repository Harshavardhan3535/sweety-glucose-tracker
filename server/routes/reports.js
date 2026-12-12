const express = require('express');
const { query } = require('../db');
const { requireAuth } = require('../middleware/auth');
const { SLOT_LABELS } = require('../validation');

const router = express.Router();
router.use(requireAuth);

function ymd(year, monthIndex, day) {
  const m = String(monthIndex + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

// Days in month (monthIndex 0-based). Uses UTC math to avoid TZ drift.
function daysInMonth(year, monthIndex) {
  return new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
}

function parseYmd(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const [y, m, d] = s.split('-').map(Number);
  if (m < 1 || m > 12 || d < 1 || d > daysInMonth(y, m - 1)) return null;
  return { y, m, d };
}

function stats(rows) {
  if (rows.length === 0) return { highest: null, lowest: null, average: null, count: 0 };
  const values = rows.map((r) => r.value);
  const sum = values.reduce((a, b) => a + b, 0);
  return {
    highest: Math.max(...values),
    lowest: Math.min(...values),
    average: Math.round((sum / values.length) * 10) / 10,
    count: values.length,
  };
}

async function rangeWithSlots(userId, start, end) {
  const r = await query(
    `SELECT reading_date::text AS reading_date, slot, value
     FROM readings
     WHERE user_id = $1 AND reading_date BETWEEN $2 AND $3
     ORDER BY reading_date ASC, id ASC`,
    [userId, start, end]
  );
  return r.rows.map((row) => ({ ...row, slotLabel: SLOT_LABELS[row.slot] || row.slot }));
}

// GET /api/reports?date=YYYY-MM-DD
router.get('/', async (req, res, next) => {
  try {
    const dateStr = req.query.date;
    const parsed = dateStr ? parseYmd(dateStr) : null;
    if (!parsed) return res.status(400).json({ error: 'Please provide a valid date (YYYY-MM-DD).' });
    const { y, m } = parsed;

    // Daily
    const dailyRows = await rangeWithSlots(req.user.id, dateStr, dateStr);

    // Month-to-date (selected month, 1st..selected date)
    const mtdStart = ymd(y, m - 1, 1);
    const mtdRows = await rangeWithSlots(req.user.id, mtdStart, dateStr);

    // Previous month (relative to SELECTED date, per brief example)
    const prevMonthIndex = m === 1 ? 11 : m - 2; // 0-based
    const prevYear = m === 1 ? y - 1 : y;
    const prevStart = ymd(prevYear, prevMonthIndex, 1);
    const prevEnd = ymd(prevYear, prevMonthIndex, daysInMonth(prevYear, prevMonthIndex));
    const prevRows = await rangeWithSlots(req.user.id, prevStart, prevEnd);

    res.json({
      selectedDate: dateStr,
      daily: {
        label: dateStr,
        ...stats(dailyRows),
        readings: dailyRows,
      },
      monthToDate: {
        label: `${mtdStart} to ${dateStr}`,
        ...stats(mtdRows),
      },
      previousMonth: {
        label: `${prevStart} to ${prevEnd}`,
        ...stats(prevRows),
      },
    });
  } catch (err) { next(err); }
});

module.exports = router;
