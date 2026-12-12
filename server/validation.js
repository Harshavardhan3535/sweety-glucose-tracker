const SLOT_LABELS = {
  morning: 'Morning (fasting)',
  after_breakfast: 'After breakfast',
  after_lunch: 'After lunch',
  after_dinner: 'After dinner',
};
const SLOTS = Object.keys(SLOT_LABELS);

const ERRORS = {
  VALUE_REQUIRED: 'Please enter a glucose value.',
  VALUE_RANGE: 'Value must be between 40 and 600 mg/dl.',
  SLOT_DUPLICATE: (slot) => `You already have an ${SLOT_LABELS[slot]} reading for this date.`,
  MAX_READINGS: 'You can add only 4 readings per day.',
  FUTURE_DATE: 'Date cannot be in the future.',
  INVALID_SLOT: 'Invalid time slot.',
  INVALID_DATE: 'Please enter a valid date.',
};

function todayISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Validate a reading payload.
 * opts: { existingReadings: [{id, reading_date, slot}], excludeId?: number, today?: 'YYYY-MM-DD' }
 * Returns exact error string or null.
 */
function validateReading(p = {}, opts = {}) {
  const { existingReadings = [], excludeId, today = todayISO() } = opts;

  if (p.value === undefined || p.value === null || p.value === '') return ERRORS.VALUE_REQUIRED;
  const v = Number(p.value);
  if (!Number.isInteger(v) || v < 40 || v > 600) return ERRORS.VALUE_RANGE;

  if (!SLOTS.includes(p.slot)) return ERRORS.INVALID_SLOT;
  if (!p.date || !/^\d{4}-\d{2}-\d{2}$/.test(p.date)) return ERRORS.INVALID_DATE;
  if (p.date > today) return ERRORS.FUTURE_DATE; // safe for YYYY-MM-DD

  const sameDay = existingReadings.filter(
    (r) => r.reading_date === p.date && r.id !== excludeId
  );
  if (sameDay.some((r) => r.slot === p.slot)) return ERRORS.SLOT_DUPLICATE(p.slot);
  if (sameDay.length >= 4) return ERRORS.MAX_READINGS;

  return null;
}

module.exports = { SLOT_LABELS, SLOTS, ERRORS, validateReading, todayISO };
