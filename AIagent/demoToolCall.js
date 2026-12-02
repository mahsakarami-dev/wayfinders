const { executeTool } = require("./toolDispatcher");

const toolRequest = {
    name: "searchFlights",
    arguments: {
        origin: "St. Petersburg",
        destination: "Rockford",
        date: "2022-03-16",
        maxPrice: 500
    }
};

const results = executeTool(
    toolRequest.name,
    toolRequest.arguments
);

console.log(results);

try {
  executeTool("searchFlights", {
    origin: "St. Petersburg",
    destination: "Rockford",
    date: "2022-03-16",
    maxFare: 500
  });
} catch (error) {
  console.log(error.message);
}