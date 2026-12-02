const { searchFlights } = require("./searchFlights");

function executeTool(toolName, args) {
   if (toolName !== "searchFlights") {
       throw new Error(`Unknown tool: ${toolName}`)
   }
   if (
    args === null || 
    typeof args !== "object" ||
    Array.isArray(args)
   ) {
    throw new Error("Tool arguments must be an object.");
   }

   const allowedKeys = ["origin", "destination", "date", "maxPrice"];

   for(const key of Object.keys(args)) {
    if(!allowedKeys.includes(key)) {
        throw new Error(`Unknown argument: ${key}`);
    }
   }

   return searchFlights(
    args.origin,
    args.destination,
    args.date,
    args.maxPrice
   )
}

module.exports = { executeTool };