const { request, app, pool, registerUser, cleanupUser } = require('./setup');

describe('Reports date math', () => {
  let A;
  const auth = () => ({ Authorization: `Bearer ${A.token}` });

  beforeAll(async () => {
    A = await registerUser({ name: 'Rep' });

    // Seed readings across months via raw insert (faster than API)
    const uid = A.user.id;
    const rows = [
      ['2026-12-12', 'morning', 110],
      ['2026-12-12', 'after_lunch', 150],
      ['2026-12-01', 'morning', 90],
      ['2026-11-30', 'morning', 200],
      ['2026-11-15', 'after_dinner', 180],
      ['2025-12-25', 'morning', 130],  // Dec of PREVIOUS year (for Jan-1 case)
      ['2026-01-01', 'morning', 140],  // for Jan-1 -> Dec 2025
    ];
    for (const [d, s, v] of rows) {
      await pool.query(
        'INSERT INTO readings (user_id,reading_date,slot,value) VALUES ($1,$2,$3,$4)',
        [uid, d, s, v]
      );
    }
  });

  afterAll(async () => {
    await cleanupUser(A.email);
    await pool.end();
  });

  test('daily picks only the selected date', async () => {
    const res = await request(app).get('/api/reports?date=2026-12-12').set(auth());
    expect(res.body.daily.count).toBe(2);
    expect(res.body.daily.highest).toBe(150);
    expect(res.body.daily.lowest).toBe(110);
    expect(res.body.daily.average).toBe(130);
  });

  test('MTD starts at day 1 of the selected month', async () => {
    const res = await request(app).get('/api/reports?date=2026-12-12').set(auth());
    expect(res.body.monthToDate.label).toBe('2026-12-01 to 2026-12-12');
    expect(res.body.monthToDate.count).toBe(3);
  });

  test('previous month is relative to the SELECTED date (Dec 12 -> Nov)', async () => {
    const res = await request(app).get('/api/reports?date=2026-12-12').set(auth());
    expect(res.body.previousMonth.label).toBe('2026-11-01 to 2026-11-30');
    expect(res.body.previousMonth.count).toBe(2);
    expect(res.body.previousMonth.highest).toBe(200);
  });

  test('January 1st -> previous month is December of PREVIOUS YEAR', async () => {
    const res = await request(app).get('/api/reports?date=2026-01-01').set(auth());
    expect(res.body.previousMonth.label).toBe('2025-12-01 to 2025-12-31');
    expect(res.body.previousMonth.count).toBe(1);
  });

  test('average rounds to 1 decimal', async () => {
    // 110 + 150 + 90 / 3 = 116.666... -> 116.7
    const res = await request(app).get('/api/reports?date=2026-12-12').set(auth());
    expect(res.body.monthToDate.average).toBe(116.7);
  });
});
