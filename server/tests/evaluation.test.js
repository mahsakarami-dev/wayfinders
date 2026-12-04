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

test('saves a full result from score.py (mode, hallucination, latency, cost)', async () => {
  const res = await postEval({
    label: 'agent-2026-12-03-1400',
    mode: 'agent',
    queries: 60,
    metrics: {
      deliveryRate: 1,
      commonsenseMicro: 0.81,
      commonsenseMacro: 0.25,
      hardMicro: null, // score.py sends null when it can't work a number out
      hardMacro: 0.4,
      finalPassRate: 0.1,
      hallucinationRate: 0.05,
      latencyMedianMs: 21000,
      latencyP95Ms: 48000.5,
      costPer100Usd: 3.12,
      avgRepairRounds: 1.4,
    },
    perRule: { 'Within budget': { passed: 40, total: 60 } },
    byLevel: { easy: { queries: 20, deliveryRate: 1, finalPassRate: 0.2 } },
    scoringErrors: [{ idx: 7, error: 'something went wrong' }],
  });

  expect(res.status).toBe(201);
  expect(res.body.mode).toBe('agent');
  expect(res.body.metrics.hallucinationRate).toBe(0.05);
  expect(res.body.metrics.costPer100Usd).toBe(3.12);
  expect(res.body.perRule['Within budget'].passed).toBe(40);
  expect(res.body.scoringErrors.length).toBe(1);
});

test('400 for an unknown mode or a negative latency', async () => {
  const res = await postEval({ ...goodRun, mode: 'random', metrics: { ...goodRun.metrics, latencyMedianMs: -5 } });
  expect(res.status).toBe(400);
  expect(res.body.details).toContain('mode: must be equal to one of the allowed values');
  expect(res.body.details).toContain('metrics.latencyMedianMs: must be >= 0');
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
