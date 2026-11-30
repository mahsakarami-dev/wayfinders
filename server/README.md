# Wayfinders server (ITEC 4020)

The server and database for Wayfinders, our AI travel planner. The user describes a trip, the AI agent searches flights, places to stay, restaurants and attractions in MongoDB, and the API returns a day-by-day plan within the budget.

- Built with: Node.js, Express, MongoDB (Mongoose), Ajv, Jest and Supertest
- Data: the [TravelPlanner](https://huggingface.co/datasets/osunlp/TravelPlanner) benchmark (OSU NLP)
- Docs: [API reference](docs/API.md) for the front end, [Agent guide](docs/AGENT.md) for the AI agent

## Setup

1. Install **Node.js 20+** and **MongoDB**. Either:
   - install MongoDB Community Server on your computer (it runs at `mongodb://127.0.0.1:27017`), or
   - make a free **MongoDB Atlas** cluster and copy its connection string
2. In a terminal, go into this folder: `cd server`
3. `npm install`
4. Create a file called `.env` in this folder with these lines (skip it if you use a local MongoDB with the default address):
   ```
   MONGO_URL=mongodb://127.0.0.1:27017/wayfinders
   PORT=4000
   CORS_ORIGIN=http://localhost:5173
   ADMIN_TOKEN=pick-a-long-random-secret
   ```
   `ADMIN_TOKEN` is needed for `POST /api/eval` and `DELETE /api/plans/:id` (send it as the `X-Admin-Token` header).
5. Load the small sample data: `npm run import:sample`
6. Start the server: `npm run dev`
7. Open http://localhost:4000/api/health. You should see `"database": "connected"`

Try making a plan:

```
curl -X POST http://localhost:4000/api/plans -H "Content-Type: application/json" -d "{\"origin\":\"Seattle\",\"destination\":\"Denver\",\"startDate\":\"2022-03-15\",\"days\":3,\"people\":2,\"budget\":1900}"
```

Sample cities: Seattle, Denver, Washington, Myrtle Beach (dates 2022-03-13 to 2022-03-19).

### The full database

1. Download `database.zip` from the [TravelPlanner README](https://github.com/OSU-NLP-Group/TravelPlanner#setup-environment) (Google Drive link)
2. Unzip it at the **top of the repo** (next to `server/`), so you have `database/flights`, `database/accommodations`, …
3. Import it:
   - Local MongoDB: `npm run import:full` (everything, about 3.8 million flights, takes a few minutes)
   - Atlas: `npm run import:atlas` (everything, but only flights from March 2022)

The `database` folder is in `.gitignore`, so it never gets committed (it's ~290 MB).

> Atlas's free tier only holds 512 MB and all the flights are over 800 MB. All the TravelPlanner validation queries are in March 2022, so `import:atlas` only keeps those flights (about 560,000). That's what the live server on EC2 uses.

## Tests

```
npm test
```

The tests start their own temporary MongoDB (with `mongodb-memory-server`), load the sample data, and check every route: the normal cases and the error cases (400, 404, 406, 413, 415, 502). The first run downloads MongoDB (~100 MB), so it takes a minute.

## Files

```
src/
  server.js                connects to MongoDB, then starts the server
  app.js                   Express app: middleware, routes, error handling
  models/                  one Mongoose model per collection
  routes/
    plans.js               POST/GET/DELETE /api/plans, export
    search.js              /api/cities and /api/search/...
    evaluation.js          /api/eval
  repositories/            all database access (plans, eval results, travel data)
  validation/              JSON Schemas + validate.js (Ajv)
  agent/                   the AI agent: tools.js, placeholderPlanner.js, index.js
  utils/                   costs.js (money), exportFormats.js (CSV + evaluation format)
scripts/import-data.js     loads the TravelPlanner CSV files into MongoDB
data/sample/               a small made-up sample in the real file layout
tests/                     Jest + Supertest tests
docs/                      API.md, AGENT.md
```

## Who does what

| Person | Part | Start here |
|---|---|---|
| Niyoosha | Server and database | this folder |
| Mahsa | Front end and evaluation | `docs/API.md` |
| Yeasin | AI agent | `docs/AGENT.md`, `src/agent/` |

## Notes for the report

- Request bodies are checked with JSON Schema (Ajv). Unknown fields are rejected. The AI's plan is checked too before it's saved.
- Status codes: 201 for new plans, 204 for deletes, 400 bad input, 404, 406, 415, 502 when the AI fails, 500 for our own bugs.
- Budget must be whole dollars, totals are rounded to cents.
- `GET /api/plans/:id` can send JSON or CSV depending on the `Accept` header.
- The import script reads the CSV files row by row, so the big flights file doesn't have to fit in memory.
- The search routes and the AI agent use the same repository functions.

## AI use

We used Claude to help write parts of this server. We read and tested all of it.

## Data

TravelPlanner is by Xie et al. (2024). The full database is not in this repo. The rows in `data/sample/` are made up for testing.
