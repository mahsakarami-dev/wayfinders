# Plugging in the AI agent (for Yeasin)

The server already does everything around the agent: it checks the request, gives the agent database search tools, checks the agent's answer, adds up the costs, saves the plan, and exports plans for the official scorer.

The agent only has to do one thing: **turn a trip request into a day-by-day plan.**

## What the agent needs to be

Make a file `src/agent/llmAgent.js` with one function:

```js
async function planTrip(request, tools) {
  // request = the trip request (see docs/API.md), e.g. request.origin, request.budget
  // tools   = database searches you can call, e.g. await tools.searchFlights({ ... })

  // ... call the AI model here ...

  return {
    days: [ /* one object per day, see below */ ],
    status: 'complete', // or 'partial' if something couldn't be found
    notes: [],          // anything the user should know
    planner: { name: 'llm-agent', model: 'claude-haiku-5-5' },
  };
}

module.exports = { planTrip };
```

Then change `src/agent/index.js` to use it:

```js
module.exports = require('./llmAgent');
```

### One day of the plan

```js
{
  day: 1,
  currentCity: 'from Seattle to Denver', // just 'Denver' on a full day there
  transportation: { mode: 'flight', from: 'Seattle', to: 'Denver', flightNumber: 'F3900111',
                    depTime: '07:10', arrTime: '10:35', cost: 364 }, // or null
  breakfast: { name: 'Rocky Bagel Co', city: 'Denver', cost: 24 },    // or null
  lunch: { name: '...', city: 'Denver', cost: 30 },
  dinner: { name: '...', city: 'Denver', cost: 36 },
  attractions: [{ name: 'City Park', city: 'Denver' }],
  accommodation: { name: 'Cozy Private Room in LoDo', city: 'Denver', cost: 96 }, // null on the last day
}
```

- `mode` is `flight`, `self-driving` or `taxi`. For driving and taxi, copy `duration` and `distance` from `getDistance`.
- **Every `cost` is the total for the whole group.** Use the functions in `src/utils/costs.js` (`flightCost`, `mealCost`, `nightCost`, `selfDrivingCost`, `taxiCost`); they follow the official evaluator's rules.
- The exact format is in `src/validation/agentPlan.schema.json`. If the agent returns something different, the API answers **502** and lists what's wrong, which helps with debugging.

## The tools

| Tool | You pass | You get |
|---|---|---|
| `searchFlights` | `{ origin, destination, date, maxPrice }` | flights, cheapest first (`price` is per person) |
| `searchAccommodations` | `{ city, roomType, houseRule, maxPrice, minOccupancy, nights }` | places to stay (`price` per night, fits `maxOccupancy` guests) |
| `searchRestaurants` | `{ city, cuisine, maxCost }` | restaurants (`avgCost` per person) |
| `searchAttractions` | `{ city }` | attractions |
| `getDistance` | `{ origin, destination }` | `{ duration, distanceText, distanceKm }` or `null` |
| `isCity` | `{ name }` | `true` / `false` (Washington is both a city and a state) |
| `citiesInState` | `{ state }` | cities in that state, for trips to several cities |

Only `city` / `origin` / `destination` / `date` are required; leave out anything you don't need.

The tool definitions for the Claude API (name, description, `input_schema`) still need to be written. They can go in `src/agent/tools.js`.

To call a tool from the agent: `await tools[name](args)`, then send the result back to the model as JSON.

## Placeholder planner

`src/agent/placeholderPlanner.js` makes a simple plan with no AI (cheapest flight, cheapest stay that fits the rules, a different restaurant for each meal). It's only there so the route works for Checkpoint 1.

## Running the official evaluation

1. Import the full database: `npm run import:full` (see README).
2. For each of our 60 test queries, `POST /api/plans` with the query's fields, its text in `query`, and its number in `evalIdx`.
3. Download the plans: `curl -o plans.jsonl http://localhost:4000/api/plans/export`. The file is already in the official format.
4. Score them with the TravelPlanner repo: `python evaluation/eval.py --set_type validation --evaluation_file_path plans.jsonl`
5. `POST /api/eval` with the results (rates from 0 to 1) so they appear on the dashboard.

The TravelPlanner team asks that test-set results go through their online leaderboard, so we only score the validation set ourselves.
