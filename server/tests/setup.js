const request = require('supertest');
const app = require('../index');
const { pool } = require('../db');

async function registerUser(overrides = {}) {
  const email = overrides.email || `u${Date.now()}${Math.random().toString(36).slice(2, 6)}@test.local`;
  const password = overrides.password || 'Test@1234';
  const name = overrides.name || 'Test User';
  const res = await request(app).post('/api/auth/register').send({ name, email, password });
  return { token: res.body.token, user: res.body.user, email, password };
}

async function cleanupUser(email) {
  await pool.query('DELETE FROM users WHERE email = $1', [email]);
}

module.exports = { request, app, pool, registerUser, cleanupUser };
