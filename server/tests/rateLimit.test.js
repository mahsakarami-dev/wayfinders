const request = require('supertest');
const app = require('../src/app');

// These requests have an empty body, so they get a 400 without needing the database.
// They still count towards the limit because the limit runs first.
beforeAll(() => {
  process.env.PLAN_RATE_LIMIT = '3';
  process.env.ADMIN_TOKEN = 'test-admin-token';
});
afterAll(() => {
  delete process.env.PLAN_RATE_LIMIT;
  delete process.env.ADMIN_TOKEN;
});

function postPlan() {
  return request(app).post('/api/plans').send({});
}

test('429 after too many plans from one IP in a minute', async () => {
  for (let i = 0; i < 3; i++) {
    const res = await postPlan();
    expect(res.status).toBe(400);
  }

  const res = await postPlan();
  expect(res.status).toBe(429);
  expect(res.headers['retry-after']).toBeDefined();
  expect(res.body.error).toMatch(/Too many trip plans/);
});

test('the admin token skips the limit (for evaluation runs)', async () => {
  const res = await request(app).post('/api/plans').set('X-Admin-Token', 'test-admin-token').send({});
  expect(res.status).toBe(400);
});

test('other routes are not limited', async () => {
  const res = await request(app).get('/api/plans/not-a-real-id');
  expect(res.status).not.toBe(429);
});
