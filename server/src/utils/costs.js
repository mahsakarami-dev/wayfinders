// Money helpers.

// The group-cost rules used by the official TravelPlanner evaluator.
function flightCost(pricePerPerson, people) {
  return pricePerPerson * people;
}

function mealCost(avgCostPerPerson, people) {
  return avgCostPerPerson * people;
}

// One listing fits maxOccupancy guests, so a bigger group needs more listings.
function nightCost(pricePerNight, people, maxOccupancy) {
  const listingsNeeded = Math.ceil(people / (maxOccupancy || 1));
  return pricePerNight * listingsNeeded;
}

// Driving: $0.05 per km per car, 5 people per car.
function selfDrivingCost(km, people) {
  const cars = Math.ceil(people / 5);
  return Math.floor(km * 0.05) * cars;
}

// Taxi: $1 per km per taxi, 4 people per taxi.
function taxiCost(km, people) {
  const taxis = Math.ceil(people / 4);
  return Math.floor(km) * taxis;
}

// Round to 2 decimals (cents) so we never show things like 59.970000000000006.
function roundToCents(amount) {
  return Math.round(amount * 100) / 100;
}

// Adds up every cost in a plan. Each cost is already a total for the whole group.
function calculateTotals(days) {
  let transportation = 0;
  let meals = 0;
  let accommodation = 0;

  for (const day of days) {
    if (day.transportation) transportation += day.transportation.cost;
    if (day.breakfast) meals += day.breakfast.cost;
    if (day.lunch) meals += day.lunch.cost;
    if (day.dinner) meals += day.dinner.cost;
    if (day.accommodation) accommodation += day.accommodation.cost;
  }

  return {
    transportation: roundToCents(transportation),
    meals: roundToCents(meals),
    accommodation: roundToCents(accommodation),
    total: roundToCents(transportation + meals + accommodation),
  };
}

// "2022-03-30" plus 3 days -> "2022-04-02"
function addDays(dateText, numberOfDays) {
  const date = new Date(dateText + 'T00:00:00Z'); // Z = UTC, so time zones don't shift the day
  date.setUTCDate(date.getUTCDate() + numberOfDays);
  return date.toISOString().slice(0, 10);
}

module.exports = {
  flightCost,
  mealCost,
  nightCost,
  selfDrivingCost,
  taxiCost,
  roundToCents,
  calculateTotals,
  addDays,
};
