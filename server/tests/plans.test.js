const request = require('supertest');
const app = require('../src/app');
const Plan = require('../src/models/Plan');
const planner = require('../src/agent');
const { startTestDatabase, stopTestDatabase, validTrip } = require('./testDatabase');

const TOKEN = 'test-admin-token';
beforeAll(async () => {
  process.env.ADMIN_TOKEN = TOKEN;
  process.env.PLAN_RATE_LIMIT = '1000'; // this file makes lots of plans (rateLimit.test.js tests the limit)
  await startTestDatabase();
});
afterAll(async () => {
  delete process.env.ADMIN_TOKEN;
  delete process.env.PLAN_RATE_LIMIT;
  await stopTestDatabase();
});
beforeEach(async () => {
  await Plan.deleteMany({}); // start every test with no saved plans
});
afterEach(() => {
  jest.restoreAllMocks(); // undo any fake planner from a test
});

function createPlan(body) {
  return request(app).post('/api/plans').send(body);
}

describe('POST /api/plans', () => {
  test('201: makes and saves a 3-day plan', async () => {
    const res = await createPlan(validTrip());

    expect(res.status).toBe(201);
    expect(res.headers.location).toBe('/api/plans/' + res.body._id);
    expect(res.body.days.length).toBe(3);
    expect(res.body.days[0].transportation.mode).toBe('flight');

    const t = res.body.totals;
    expect(t.total).toBeCloseTo(t.transportation + t.meals + t.accommodation, 2);
    expect(res.body.withinBudget).toBe(t.total <= 1900);
  });

  test('follows the rules: no flight, cuisines, room type, house rule', async () => {
    const res = await createPlan(validTrip({
      origin: 'Washington',
      destination: 'Myrtle Beach',
      startDate: '2022-03-13',
      people: 3,
      constraints: { transportation: 'no flight', cuisines: ['Indian', 'Mexican'], roomType: 'entire room', houseRule: 'parties' },
    }));
    expect(res.status).toBe(201);
    const days = res.body.days;

    expect(days[0].transportation.mode).toBe('self-driving');
    expect(days[0].accommodation.name).toBe('Oceanview Condo 3BR');

    // every meal is a different restaurant, and both cuisines are included
    const meals = [];
    for (const day of days) {
      for (const meal of [day.breakfast, day.lunch, day.dinner]) {
        if (meal) meals.push(meal.name);
      }
    }
    expect(new Set(meals).size).toBe(meals.length);
    expect(meals).toContain('Curry House');
    expect(meals).toContain('Casa Playa');
  });

  test('a state as the destination picks a city in that state', async () => {
    const res = await createPlan(validTrip({ destination: 'Colorado' }));
    expect(res.body.days[1].currentCity).toBe('Denver');
  });

  test('"Washington" is the city, not the state', async () => {
    const res = await createPlan(validTrip({ origin: 'Myrtle Beach', destination: 'Washington', startDate: '2022-03-13' }));
    expect(res.body.days[1].currentCity).toBe('Washington');
  });

  test('a city with no data gives a "partial" plan with notes', async () => {
    const res = await createPlan(validTrip({ destination: 'Atlantis' }));
    expect(res.status).toBe(201);
    expect(res.body.status).toBe('partial');
    expect(res.body.notes.length).toBeGreaterThan(0);
  });

  test('400 when budget is missing', async () => {
    const trip = validTrip();
    delete trip.budget;
    const res = await createPlan(trip);
    expect(res.status).toBe(400);
    expect(res.body.details).toContain("body: must have required property 'budget'");
  });

  test('400 when budget has decimals (money must be whole dollars)', async () => {
    const res = await createPlan(validTrip({ budget: 1900.5 }));
    expect(res.status).toBe(400);
    expect(res.body.details).toContain('budget: must be integer');
  });

  test('400 for an unknown field', async () => {
    const res = await createPlan(validTrip({ isAdmin: true }));
    expect(res.status).toBe(400);
    expect(res.body.details).toContain('body: unknown field "isAdmin"');
  });

  test('400 for a bad date and too many days', async () => {
    const res = await createPlan(validTrip({ startDate: '15/03/2022', days: 30 }));
    expect(res.status).toBe(400);
    expect(res.body.details.length).toBe(2);
  });

  test('400 when the JSON itself is broken', async () => {
    const res = await request(app).post('/api/plans').set('Content-Type', 'application/json').send('{"origin": ');
    expect(res.status).toBe(400);
  });

  test('415 when the body is a form instead of JSON', async () => {
    const res = await request(app).post('/api/plans').type('form').send('origin=Seattle');
    expect(res.status).toBe(415);
  });

  test('413 when the body is bigger than 100 KB', async () => {
    const res = await createPlan(validTrip({ query: 'x'.repeat(200 * 1024) }));
    expect(res.status).toBe(413);
  });

  test('502 when the planner (AI) fails', async () => {
    jest.spyOn(planner, 'planTrip').mockRejectedValue(new Error('AI service is down'));
    const res = await createPlan(validTrip());
    expect(res.status).toBe(502);
  });

  test('502 when the planner returns a plan in the wrong format', async () => {
    jest.spyOn(planner, 'planTrip').mockResolvedValue({ days: [{ day: 1 }] });
    const res = await createPlan(validTrip());
    expect(res.status).toBe(502);
    expect(res.body.details.length).toBeGreaterThan(0);
  });
});

describe('reading, listing and deleting plans', () => {
  test('GET /api/plans/:id returns the saved plan', async () => {
    const created = await createPlan(validTrip());
    const res = await request(app).get('/api/plans/' + created.body._id);
    expect(res.status).toBe(200);
    expect(res.body.totals).toEqual(created.body.totals);
  });

  test('Accept: text/csv returns the plan as a CSV file', async () => {
    const created = await createPlan(validTrip());
    const res = await request(app).get('/api/plans/' + created.body._id).set('Accept', 'text/csv');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('text/csv');
    expect(res.text.startsWith('day,current_city,transportation')).toBe(true);
  });

  test('406 when asking for a format we do not have (XML)', async () => {
    const created = await createPlan(validTrip());
    const res = await request(app).get('/api/plans/' + created.body._id).set('Accept', 'application/xml');
    expect(res.status).toBe(406);
  });

  test('404 for an id that does not exist, or is not a real id', async () => {
    const res1 = await request(app).get('/api/plans/aaaaaaaaaaaaaaaaaaaaaaaa');
    const res2 = await request(app).get('/api/plans/not-an-id');
    expect(res1.status).toBe(404);
    expect(res2.status).toBe(404);
  });

  test('the list is newest first, in pages, without the days', async () => {
    await createPlan(validTrip({ budget: 1000 }));
    await createPlan(validTrip({ budget: 2000 }));
    await createPlan(validTrip({ budget: 3000 }));

    const page1 = await request(app).get('/api/plans?limit=2&page=1');
    expect(page1.body.total).toBe(3);
    expect(page1.body.items.map((p) => p.request.budget)).toEqual([3000, 2000]);
    expect(page1.body.items[0].days).toBeUndefined();

    const page2 = await request(app).get('/api/plans?limit=2&page=2');
    expect(page2.body.items.map((p) => p.request.budget)).toEqual([1000]);
  });

  test('DELETE removes the plan (204), then it is gone (404)', async () => {
    const created = await createPlan(validTrip());
    const del = await request(app).delete('/api/plans/' + created.body._id).set('X-Admin-Token', TOKEN);
    expect(del.status).toBe(204);

    const get = await request(app).get('/api/plans/' + created.body._id);
    expect(get.status).toBe(404);
  });

  test('DELETE without the admin token is 401 and the plan stays', async () => {
    const created = await createPlan(validTrip());
    const del = await request(app).delete('/api/plans/' + created.body._id);
    expect(del.status).toBe(401);

    const get = await request(app).get('/api/plans/' + created.body._id);
    expect(get.status).toBe(200);
  });

  test('export gives one line per plan in the official TravelPlanner format', async () => {
    await createPlan(validTrip({ evalIdx: 7, query: 'Plan a trip from Seattle to Denver' }));
    const res = await request(app).get('/api/plans/export');

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('application/x-ndjson');
    const line = JSON.parse(res.text.trim().split('\n')[0]);
    expect(line.idx).toBe(7);
    expect(line.query).toBe('Plan a trip from Seattle to Denver');
    expect(Object.keys(line.plan[0]).sort()).toEqual(
      ['accommodation', 'attraction', 'breakfast', 'current_city', 'days', 'dinner', 'lunch', 'transportation']
    );
    expect(line.plan[0].transportation.startsWith('Flight Number: ')).toBe(true);
    expect(line.plan[0].breakfast).toBe('-');
  });
});
