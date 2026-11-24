const request = require('supertest');
const app = require('../src/app');
const { startTestDatabase, stopTestDatabase } = require('./testDatabase');

const TOKEN = 'test-admin-token';
beforeAll(async () => {
  process.env.ADMIN_TOKEN = TOKEN;
  await startTestDatabase();
});
afterAll(async () => {
  delete process.env.ADMIN_TOKEN;
  await stopTestDatabase();
});

const goodRun = {
  label: 'placeholder baseline',
  queries: 60,
  metrics: { deliveryRate: 1, finalPassRate: 0.03 },
};

function postEval(body) {
  return request(app).post('/api/eval').set('X-Admin-Token', TOKEN).send(body);
}

test('POST then GET evaluation results (newest first)', async () => {
  await postEval({ ...goodRun, label: 'first' });
  const res = await postEval({ ...goodRun, label: 'second' });
  expect(res.status).toBe(201);
  expect(res.body.split).toBe('validation');

  const list = await request(app).get('/api/eval');
  expect(list.body.items.map((r) => r.label)).toEqual(['second', 'first']);
});

test('400 when a rate is a percentage (100) instead of 0 to 1', async () => {
  const res = await postEval({ label: 'x', metrics: { deliveryRate: 100, finalPassRate: 0.1 } });
  expect(res.status).toBe(400);
  expect(res.body.details).toContain('metrics.deliveryRate: must be <= 1');
});

describe('POST /api/eval needs the admin token', () => {
  test('401 without the token', async () => {
    const res = await request(app).post('/api/eval').send(goodRun);
    expect(res.status).toBe(401);
  });

  test('401 with a wrong token', async () => {
    const res = await request(app).post('/api/eval').set('X-Admin-Token', 'wrong').send(goodRun);
    expect(res.status).toBe(401);
  });

  test('403 when the server has no ADMIN_TOKEN', async () => {
    delete process.env.ADMIN_TOKEN;
    const res = await request(app).post('/api/eval').set('X-Admin-Token', TOKEN).send(goodRun);
    process.env.ADMIN_TOKEN = TOKEN;
    expect(res.status).toBe(403);
  });
});
