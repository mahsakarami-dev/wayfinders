const request = require('supertest');
const app = require('../src/app');
const { startTestDatabase, stopTestDatabase } = require('./testDatabase');

beforeAll(startTestDatabase);
afterAll(stopTestDatabase);

test('GET /api/health says the database is connected', async () => {
  const res = await request(app).get('/api/health');
  expect(res.status).toBe(200);
  expect(res.body.database).toBe('connected');
});

describe('GET /api/cities', () => {
  test('finds cities by the first letters (any case)', async () => {
    const res = await request(app).get('/api/cities?q=den');
    expect(res.status).toBe(200);
    expect(res.body.items[0].name).toBe('Denver');
  });

  test('finds cities in a state', async () => {
    const res = await request(app).get('/api/cities?state=South Carolina');
    expect(res.body.items.length).toBe(1);
    expect(res.body.items[0].name).toBe('Myrtle Beach');
  });
});

describe('GET /api/search/flights', () => {
  test('returns flights, cheapest first', async () => {
    const res = await request(app).get('/api/search/flights?origin=Seattle&destination=Denver&date=2022-03-15');
    expect(res.status).toBe(200);
    expect(res.body.count).toBe(2);
    expect(res.body.items[0].price).toBeLessThanOrEqual(res.body.items[1].price);
  });

  test('maxPrice removes expensive flights', async () => {
    const res = await request(app).get('/api/search/flights?origin=Seattle&destination=Denver&date=2022-03-15&maxPrice=200');
    expect(res.body.count).toBe(1);
  });

  test('400 when destination is missing', async () => {
    const res = await request(app).get('/api/search/flights?origin=Seattle&date=2022-03-15');
    expect(res.status).toBe(400);
  });

  test('400 when the date is in the wrong format', async () => {
    const res = await request(app).get('/api/search/flights?origin=Seattle&destination=Denver&date=15-03-2022');
    expect(res.status).toBe(400);
  });

  test('400 when maxPrice is not a number', async () => {
    const res = await request(app).get('/api/search/flights?origin=Seattle&destination=Denver&date=2022-03-15&maxPrice=abc');
    expect(res.status).toBe(400);
  });
});

describe('GET /api/search/accommodations', () => {
  test('"not shared room" leaves out shared rooms', async () => {
    const res = await request(app).get('/api/search/accommodations?city=Denver&roomType=not shared room');
    expect(res.body.count).toBe(4);
    for (const place of res.body.items) {
      expect(place.roomType).not.toBe('Shared room');
    }
  });

  test('"entire room" means "Entire home/apt" in the data', async () => {
    const res = await request(app).get('/api/search/accommodations?city=Denver&roomType=entire room');
    for (const place of res.body.items) {
      expect(place.roomType).toBe('Entire home/apt');
    }
  });

  test('houseRule "pets" leaves out places that say "No pets"', async () => {
    const res = await request(app).get('/api/search/accommodations?city=Denver&houseRule=pets');
    expect(res.body.count).toBe(4);
    for (const place of res.body.items) {
      expect(place.houseRules).not.toContain('No pets');
    }
  });

  test('400 for a room type that does not exist', async () => {
    const res = await request(app).get('/api/search/accommodations?city=Denver&roomType=castle');
    expect(res.status).toBe(400);
  });
});

describe('restaurants, attractions and distance', () => {
  test('cuisine finds restaurants that list it', async () => {
    const res = await request(app).get('/api/search/restaurants?city=Denver&cuisine=Mediterranean');
    const names = res.body.items.map((r) => r.name);
    expect(names).toEqual(['Olive Grove', 'Trattoria Rossa']); // cheapest first
  });

  test('attractions in a city', async () => {
    const res = await request(app).get('/api/search/attractions?city=Myrtle Beach');
    expect(res.body.count).toBe(4);
  });

  test('distance between two cities', async () => {
    const res = await request(app).get('/api/search/distance?origin=Washington&destination=Myrtle Beach');
    expect(res.status).toBe(200);
    expect(res.body.distanceKm).toBe(650);
  });

  test('404 when we have no distance for those cities', async () => {
    const res = await request(app).get('/api/search/distance?origin=Denver&destination=Myrtle Beach');
    expect(res.status).toBe(404);
  });
});

describe('query values must be plain text', () => {
  test('400 for city[$ne]=x', async () => {
    const res = await request(app).get('/api/search/restaurants?city[$ne]=x');
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('city must be a single text value');
  });

  test('400 for q[]=a&q[]=b', async () => {
    const res = await request(app).get('/api/cities?q[]=a&q[]=b');
    expect(res.status).toBe(400);
  });
});

test('404 for a route that does not exist', async () => {
  const res = await request(app).get('/api/nothing-here');
  expect(res.status).toBe(404);
});
