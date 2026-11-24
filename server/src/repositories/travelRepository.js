// All database access for the TravelPlanner data (flights, stays, restaurants, ...).
// Used by the search routes and the AI agent, so both get the same results.
// City names must match the data exactly ("Denver", not "denver").

const Flight = require('../models/Flight');
const Accommodation = require('../models/Accommodation');
const Restaurant = require('../models/Restaurant');
const Attraction = require('../models/Attraction');
const Distance = require('../models/Distance');
const City = require('../models/City');

// The words users pick -> the values used in the dataset.
const ROOM_TYPES = {
  'entire room': 'Entire home/apt',
  'private room': 'Private room',
  'shared room': 'Shared room',
};

const HIDE_ID = '-_id'; // we don't need MongoDB's _id in search results

async function searchFlights({ origin, destination, date, maxPrice, limit = 20 }) {
  const filter = { origin: origin, destination: destination, date: date };
  if (maxPrice !== undefined) {
    filter.price = { $lte: maxPrice };
  }
  return Flight.find(filter).sort({ price: 1 }).limit(limit).select(HIDE_ID);
}

async function searchAccommodations({ city, roomType, houseRule, maxPrice, minOccupancy, nights, limit = 20 }) {
  const filter = { city: city };

  if (roomType === 'not shared room') {
    filter.roomType = { $ne: 'Shared room' };
  } else if (roomType) {
    filter.roomType = ROOM_TYPES[roomType];
  }

  // If the guests need e.g. "pets", skip listings whose rules say "No pets".
  if (houseRule) {
    filter.houseRules = { $not: new RegExp('No ' + houseRule) };
  }
  if (maxPrice !== undefined) {
    filter.price = { $lte: maxPrice };
  }
  if (minOccupancy !== undefined) {
    filter.maxOccupancy = { $gte: minOccupancy };
  }
  // Only places whose minimum stay fits the trip.
  if (nights !== undefined) {
    filter.minNights = { $lte: nights };
  }

  return Accommodation.find(filter).sort({ price: 1 }).limit(limit).select(HIDE_ID);
}

async function searchRestaurants({ city, cuisine, maxCost, limit = 20 }) {
  const filter = { city: city };
  if (cuisine) {
    filter.cuisines = cuisine; // matches if the cuisines list contains it
  }
  if (maxCost !== undefined) {
    filter.avgCost = { $lte: maxCost };
  }
  return Restaurant.find(filter).sort({ avgCost: 1 }).limit(limit).select(HIDE_ID);
}

async function searchAttractions({ city, limit = 20 }) {
  return Attraction.find({ city: city }).sort({ name: 1 }).limit(limit).select(HIDE_ID);
}

// Returns one distance, or null if we don't have that pair of cities.
async function getDistance({ origin, destination }) {
  return Distance.findOne({ origin: origin, destination: destination }).select(HIDE_ID);
}

// For autocomplete: cities whose name starts with what the user typed.
async function listCities({ startsWith, state, limit = 20 }) {
  const filter = {};
  if (startsWith) {
    // Escape characters like ( or . so they're treated as plain text, not regex.
    const safeText = startsWith.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.name = new RegExp('^' + safeText, 'i');
  }
  if (state) {
    filter.state = state;
  }
  return City.find(filter).sort({ name: 1 }).limit(limit).select(HIDE_ID);
}

// Some names are both a city and a state (Washington!), so the agent can check.
async function isCity(name) {
  const city = await City.findOne({ name: name });
  return city !== null;
}

async function citiesInState(state) {
  return City.find({ state: state }).sort({ name: 1 }).select(HIDE_ID);
}

module.exports = {
  ROOM_TYPES,
  searchFlights,
  searchAccommodations,
  searchRestaurants,
  searchAttractions,
  getDistance,
  listCities,
  isCity,
  citiesInState,
};
