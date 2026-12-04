const flightTool = {
    name: "searchFlights",
    description: 
    "Search historical flight records by origin, destination, and date" +
    "Optionally limit the price of a single flight" +
    "Results do not represent live availability",

    parameters: {
        type: "object",
        properties: {
            origin: {
                type: "string",
                description: "Origin city, such as St. Petersburg"
            },
            destination: {
                type: "string",
                description: "Destination city, such as Rockford"
            },
            date: {
                type: "string",
                description: "Flight date in YYYY-MM-DD format"
            },
            maxPrice: {
                type: "number",
                minimum: 0,
                description: "Optional maximum price for one flight record"
            }
        },
        required: ["origin", "destination", "date"],
        additionalProperties: false
    }
};

module.exports = { flightTool };