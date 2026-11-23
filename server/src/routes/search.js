// Read-only searches in the TravelPlanner data.
// The front end uses these for autocomplete and browsing.
//   GET /api/cities
//   GET /api/search/flights | accommodations | restaurants | attractions | distance
const express = require('express');
const travelSearch = require('../repositories/travelRepository');

const router = express.Router();

// Query values must be strings (blocks things like ?city[$ne]=x).
router.use(['/cities', '/search'], (req, res, next) => {
  for (const name of Object.keys(req.query)) {
    if (typeof req.query[name] !== 'string') {
      return res.status(400).json({ error: `${name} must be a single text value` });
    }
  }
  next();
});

const ROOM_TYPES = ['entire room', 'private room', 'shared room', 'not shared room'];
const HOUSE_RULES = ['parties', 'smoking', 'children under 10', 'pets', 'visitors'];

// Reads ?limit= (default 20, max 100).
function getLimit(req) {
  const limit = parseInt(req.query.limit) || 20;
  return Math.min(100, Math.max(1, limit));
}

// Reads an optional number from the query string.
// Returns undefined if it's missing, or NaN if it's not a valid number.
function getNumber(req, name) {
  if (req.query[name] === undefined || req.query[name] === '') return undefined;
  const value = Number(req.query[name]);
  if (isNaN(value) || value < 0) return NaN;
  return value;
}

router.get('/cities', async (req, res, next) => {
  try {
    const cities = await travelSearch.listCities({
      startsWith: req.query.q,
      state: req.query.state,
      limit: getLimit(req),
    });
    res.json({ items: cities, count: cities.length });
  } catch (err) {
    next(err);
  }
});

router.get('/search/flights', async (req, res, next) => {
  const { origin, destination, date } = req.query;
  const maxPrice = getNumber(req, 'maxPrice');

  if (!origin || !destination || !date) {
    return res.status(400).json({ error: 'origin, destination and date are required' });
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return res.status(400).json({ error: 'date must look like YYYY-MM-DD' });
  }
  if (Number.isNaN(maxPrice)) {
    return res.status(400).json({ error: 'maxPrice must be a positive number' });
  }

  try {
    const flights = await travelSearch.searchFlights({ origin, destination, date, maxPrice, limit: getLimit(req) });
    res.json({ items: flights, count: flights.length });
  } catch (err) {
    next(err);
  }
});

router.get('/search/accommodations', async (req, res, next) => {
  const { city, roomType, houseRule } = req.query;
  const maxPrice = getNumber(req, 'maxPrice');
  const minOccupancy = getNumber(req, 'minOccupancy');
  const nights = getNumber(req, 'nights');

  if (!city) {
    return res.status(400).json({ error: 'city is required' });
  }
  if (roomType && !ROOM_TYPES.includes(roomType)) {
    return res.status(400).json({ error: 'roomType must be one of: ' + ROOM_TYPES.join(', ') });
  }
  if (houseRule && !HOUSE_RULES.includes(houseRule)) {
    return res.status(400).json({ error: 'houseRule must be one of: ' + HOUSE_RULES.join(', ') });
  }
  if (Number.isNaN(maxPrice) || Number.isNaN(minOccupancy) || Number.isNaN(nights)) {
    return res.status(400).json({ error: 'maxPrice, minOccupancy and nights must be positive numbers' });
  }

  try {
    const places = await travelSearch.searchAccommodations({
      city, roomType, houseRule, maxPrice, minOccupancy, nights, limit: getLimit(req),
    });
    res.json({ items: places, count: places.length });
  } catch (err) {
    next(err);
  }
});

router.get('/search/restaurants', async (req, res, next) => {
  const { city, cuisine } = req.query;
  const maxCost = getNumber(req, 'maxCost');

  if (!city) {
    return res.status(400).json({ error: 'city is required' });
  }
  if (Number.isNaN(maxCost)) {
    return res.status(400).json({ error: 'maxCost must be a positive number' });
  }

  try {
    const restaurants = await travelSearch.searchRestaurants({ city, cuisine, maxCost, limit: getLimit(req) });
    res.json({ items: restaurants, count: restaurants.length });
  } catch (err) {
    next(err);
  }
});

router.get('/search/attractions', async (req, res, next) => {
  if (!req.query.city) {
    return res.status(400).json({ error: 'city is required' });
  }

  try {
    const attractions = await travelSearch.searchAttractions({ city: req.query.city, limit: getLimit(req) });
    res.json({ items: attractions, count: attractions.length });
  } catch (err) {
    next(err);
  }
});

// Returns one object (not a list), or 404 if we don't know that pair of cities.
router.get('/search/distance', async (req, res, next) => {
  const { origin, destination } = req.query;
  if (!origin || !destination) {
    return res.status(400).json({ error: 'origin and destination are required' });
  }

  try {
    const distance = await travelSearch.getDistance({ origin, destination });
    if (!distance) {
      return res.status(404).json({ error: 'No distance data for those two cities' });
    }
    res.json(distance);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
