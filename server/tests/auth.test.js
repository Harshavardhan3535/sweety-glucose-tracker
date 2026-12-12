const { request, app, pool, registerUser, cleanupUser } = require('./setup');

describe('Auth + user isolation', () => {
  let A, B;

  beforeAll(async () => {
    A = await registerUser({ name: 'Alice' });
    B = await registerUser({ name: 'Bob' });
  });

  afterAll(async () => {
    await cleanupUser(A.email);
    await cleanupUser(B.email);
    await pool.end();
  });

  test('register returns token + user, never the password', async () => {
    expect(A.token).toBeTruthy();
    expect(A.user.email).toBe(A.email);
    expect(A.user.password_hash).toBeUndefined();
  });

  test('login with wrong password is 401', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: A.email, password: 'wrong',
    });
    expect(res.status).toBe(401);
  });

  test('User A cannot see User B readings (isolation)', async () => {
    await request(app).post('/api/readings')
      .set('Authorization', `Bearer ${B.token}`)
      .send({ date: '2026-12-01', slot: 'morning', value: 100 });

    const aList = await request(app).get('/api/readings')
      .set('Authorization', `Bearer ${A.token}`);
    expect(aList.status).toBe(200);
    expect(aList.body.readings).toHaveLength(0);

    const bList = await request(app).get('/api/readings')
      .set('Authorization', `Bearer ${B.token}`);
    expect(bList.body.readings).toHaveLength(1);
  });

  test('reports are also user-scoped', async () => {
    const aReport = await request(app).get('/api/reports?date=2026-12-01')
      .set('Authorization', `Bearer ${A.token}`);
    expect(aReport.body.daily.count).toBe(0);
    expect(aReport.body.monthToDate.count).toBe(0);
  });

  test('no token -> 401', async () => {
    const res = await request(app).get('/api/readings');
    expect(res.status).toBe(401);
  });
});
