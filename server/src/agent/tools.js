// search functions the agent can call (from travelRepository)
// Yeasin: tool definitions for the LLM go here
const travelSearch = require('../repositories/travelRepository');

const tools = {
  searchFlights: travelSearch.searchFlights,
  searchAccommodations: travelSearch.searchAccommodations,
  searchRestaurants: travelSearch.searchRestaurants,
  searchAttractions: travelSearch.searchAttractions,
  getDistance: travelSearch.getDistance,
  isCity: (args) => travelSearch.isCity(args.name),
  citiesInState: (args) => travelSearch.citiesInState(args.state),
};

module.exports = { tools };
