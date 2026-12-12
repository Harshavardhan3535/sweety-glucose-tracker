const express = require('express');
const { query } = require('../db');
const { requireAuth } = require('../middleware/auth');
const { validateReading, ERRORS } = require('../validation');

const router = express.Router();
router.use(requireAuth);

async function fetchUserReadings(userId) {
  const r = await query(
    'SELECT id, reading_date::text AS reading_date, slot, value FROM readings WHERE user_id = $1 ORDER BY reading_date DESC, id DESC',
    [userId]
  );
  return r.rows;
}

// GET /api/readings  (?date=YYYY-MM-DD optional)
router.get('/', async (req, res, next) => {
  try {
    const { date } = req.query;
    let rows;
    if (date) {
      const r = await query(
        'SELECT id, reading_date::text AS reading_date, slot, value FROM readings WHERE user_id = $1 AND reading_date = $2 ORDER BY id ASC',
        [req.user.id, date]
      );
      rows = r.rows;
    } else {
      rows = await fetchUserReadings(req.user.id);
    }
    res.json({ readings: rows });
  } catch (err) { next(err); }
});

// POST /api/readings
router.post('/', async (req, res, next) => {
  try {
    const { date, slot, value } = req.body || {};
    const existing = await fetchUserReadings(req.user.id);

    const error = validateReading({ date, slot, value }, { existingReadings: existing });
    if (error) return res.status(400).json({ error });

    const inserted = await query(
      `INSERT INTO readings (user_id, reading_date, slot, value)
       VALUES ($1, $2, $3, $4)
       RETURNING id, reading_date::text AS reading_date, slot, value`,
      [req.user.id, date, slot, Number(value)]
    );
    res.status(201).json({ reading: inserted.rows[0] });
  } catch (err) { next(err); }
});

// PUT /api/readings/:id  (excludes self when re-validating)
router.put('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid reading id.' });

    const owned = await query('SELECT id FROM readings WHERE id = $1 AND user_id = $2', [id, req.user.id]);
    if (owned.rowCount === 0) return res.status(404).json({ error: 'Reading not found.' });

    const { date, slot, value } = req.body || {};
    const existing = await fetchUserReadings(req.user.id);

    const error = validateReading(
      { date, slot, value },
      { existingReadings: existing, excludeId: id }  // <-- the trap
    );
    if (error) return res.status(400).json({ error });

    const updated = await query(
      `UPDATE readings
       SET reading_date = $1, slot = $2, value = $3, updated_at = NOW()
       WHERE id = $4 AND user_id = $5
       RETURNING id, reading_date::text AS reading_date, slot, value`,
      [date, slot, Number(value), id, req.user.id]
    );
    res.json({ reading: updated.rows[0] });
  } catch (err) { next(err); }
});

// DELETE /api/readings/:id
router.delete('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const deleted = await query('DELETE FROM readings WHERE id = $1 AND user_id = $2 RETURNING id', [id, req.user.id]);
    if (deleted.rowCount === 0) return res.status(404).json({ error: 'Reading not found.' });
    res.json({ ok: true });
  } catch (err) { next(err); }
});

module.exports = router;
