// simple planner with no AI, so POST /api/plans works until the agent is ready
// Yeasin: the agent needs the same function: planTrip(request, tools)
// output format is in src/validation/agentPlan.schema.json

const { flightCost, mealCost, nightCost, selfDrivingCost, taxiCost, addDays } = require('../utils/costs');

// How to get from one city to another: a flight if allowed, otherwise drive or taxi.
async function findTransport(tools, from, to, date, people, transportRule) {
  if (transportRule !== 'no flight') {
    const flights = await tools.searchFlights({ origin: from, destination: to, date: date, limit: 1 });
    if (flights.length > 0) {
      const flight = flights[0];
      return {
        mode: 'flight',
        from: from,
        to: to,
        flightNumber: flight.flightNumber,
        depTime: flight.depTime,
        arrTime: flight.arrTime,
        duration: flight.duration,
        cost: flightCost(flight.price, people),
      };
    }
  }

  const distance = await tools.getDistance({ origin: from, destination: to });
  if (!distance) {
    return null;
  }

  if (transportRule === 'no self-driving') {
    return { mode: 'taxi', from: from, to: to, duration: distance.duration, distance: distance.distanceText,
      cost: taxiCost(distance.distanceKm, people) };
  }
  return { mode: 'self-driving', from: from, to: to, duration: distance.duration, distance: distance.distanceText,
    cost: selfDrivingCost(distance.distanceKm, people) };
}

async function planTrip(request, tools) {
  const origin = request.origin;
  const days = request.days;
  const people = request.people;
  const constraints = request.constraints || {};
  const notes = [];

  // 1. Pick the city. If the destination is a state, use its first city
  //    (the real agent should plan several cities).
  let city = request.destination;
  const destinationIsCity = await tools.isCity({ name: city });
  if (!destinationIsCity) {
    const cities = await tools.citiesInState({ state: city });
    if (cities.length > 0) {
      city = cities[0].name;
      notes.push(`The placeholder planner only plans one city, so it chose ${city}, ${request.destination}.`);
    }
  }

  // 2. Getting there and back.
  const lastDate = addDays(request.startDate, days - 1);
  const goThere = await findTransport(tools, origin, city, request.startDate, people, constraints.transportation);
  let goBack = null;
  if (days > 1) {
    goBack = await findTransport(tools, city, origin, lastDate, people, constraints.transportation);
  }
  if (!goThere) notes.push(`No way found to get from ${origin} to ${city}.`);
  if (days > 1 && !goBack) notes.push(`No way found to get back from ${city} to ${origin}.`);

  // 3. The cheapest place to stay for the whole group that follows the rules.
  let stay = null;
  const nights = days - 1;
  if (nights > 0) {
    const places = await tools.searchAccommodations({
      city: city,
      roomType: constraints.roomType,
      houseRule: constraints.houseRule,
      nights: nights,
      limit: 50,
    });
    for (const place of places) {
      const costPerNight = nightCost(place.price, people, place.maxOccupancy);
      if (stay === null || costPerNight < stay.cost) {
        stay = { name: place.name, city: place.city, cost: costPerNight };
      }
    }
    if (stay === null) notes.push(`No place to stay in ${city} matches the rules.`);
  }

  // 4. Restaurants: never the same one twice, and each requested cuisine at least once.
  const restaurantQueue = [];
  const usedNames = [];
  for (const cuisine of constraints.cuisines || []) {
    const matches = await tools.searchRestaurants({ city: city, cuisine: cuisine, limit: 10 });
    const unused = matches.find((r) => !usedNames.includes(r.name));
    if (unused) {
      restaurantQueue.push(unused);
      usedNames.push(unused.name);
    } else {
      notes.push(`No ${cuisine} restaurant found in ${city}.`);
    }
  }
  const allRestaurants = await tools.searchRestaurants({ city: city, limit: 60 });
  for (const r of allRestaurants) {
    if (!usedNames.includes(r.name)) {
      restaurantQueue.push(r);
      usedNames.push(r.name);
    }
  }

  // Takes the next restaurant from the queue (or null if we ran out).
  function nextMeal() {
    const r = restaurantQueue.shift();
    if (!r) return null;
    return { name: r.name, city: r.city, cost: mealCost(r.avgCost, people) };
  }

  const attractions = await tools.searchAttractions({ city: city, limit: days });

  // 5. Build the days.
  const plan = [];
  for (let dayNumber = 1; dayNumber <= days; dayNumber++) {
    const isFirstDay = dayNumber === 1;
    const isLastDay = dayNumber === days && days > 1;

    const day = {
      day: dayNumber,
      currentCity: city,
      transportation: null,
      breakfast: null,
      lunch: null,
      dinner: null,
      attractions: [],
      accommodation: null,
    };

    if (isFirstDay) {
      day.currentCity = `from ${origin} to ${city}`;
      day.transportation = goThere;
    }
    if (isLastDay) {
      day.currentCity = `from ${city} to ${origin}`;
      day.transportation = goBack;
    }

    if (!isFirstDay) day.breakfast = nextMeal(); // the first day starts with travel
    day.lunch = nextMeal();
    if (!isLastDay) day.dinner = nextMeal(); // the last day ends with travel

    const attraction = attractions[dayNumber - 1];
    if (attraction) day.attractions.push({ name: attraction.name, city: attraction.city });

    if (!isLastDay && stay) day.accommodation = stay;

    plan.push(day);
  }

  let status = 'complete';
  for (const note of notes) {
    if (note.startsWith('No ')) status = 'partial';
  }

  return { days: plan, status: status, notes: notes, planner: { name: 'placeholder-rules', model: 'none' } };
}

module.exports = { planTrip };
