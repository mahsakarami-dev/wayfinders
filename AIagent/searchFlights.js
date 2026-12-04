const flights = [

    {
        flightNumber: "F3573659",
        origin: "St. Petersburg",
        destination: "Rockford",
        date: "2022-03-16",
        price: 474
    },
    {
        flightNumber: "F3573120",
        origin: "Rockford",
        destination: "St. Petersburg",
        date: "2022-03-18",
        price: 346
    }
];

function searchFlights(origin, destination, date, maxPrice = Infinity) {
    
    if(typeof origin !== "string" || origin.trim() === "") {
        throw new Error("Origin must be a non-empty String");
    }
    if(typeof destination !== "string" || destination.trim() === "") {
        throw new Error("Destination must be a non-empty String");
    }
    if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        throw new Error("Date must use YYYY-MM-DD format.");
    }

        const parsedDate = new Date(`${date}T00:00:00.000Z`);

    if (Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== date) {
        throw new Error("Date must be a real calendar date.");
    }

    if( typeof maxPrice !=="number"|| Number.isNaN(maxPrice)|| maxPrice < 0) {
        throw new Error("Max price must be a number greater than or equal to 0 ");
    }
    
    return flights.filter(flight => 
        flight.origin === origin &&
        flight.destination === destination &&
        flight.date === date &&
        flight.price <= maxPrice
    );
}

module.exports = { searchFlights };