# Wayfinders API

Base URL while developing: `http://localhost:4000/api`

Every response is JSON unless noted. Errors look like this:

```json
{ "error": "Invalid trip request", "details": ["body: unknown field \"x\"", "budget: must be integer"] }
```

`details` is only there for validation errors. Show those messages next to the form.

## Status codes

| Code | Meaning |
|---|---|
| 200 | OK |
| 201 | Created (a new plan or evaluation result) |
| 204 | Deleted |
| 400 | Something is wrong with the request (missing field, wrong type, bad date, unknown field, broken JSON) |
| 404 | Not found (plan, route or city pair) |
| 406 | The `Accept` header asks for a format we can't send |
| 413 | Body bigger than 100 KB |
| 415 | Body isn't JSON (send `Content-Type: application/json`) |
| 429 | Too many plans from one IP address in a minute (`POST /api/plans` only) |
| 500 | A bug or database problem on our side |
| 502 | The trip planner (AI) failed or returned a broken plan |
| 503 | Database not connected (health check) |

> **City names must match the data exactly**, e.g. "Denver" not "denver". Use `GET /api/cities` for autocomplete so users pick real names.

---

## Plans

### `POST /api/plans`: make a trip plan

```json
{
  "query": "3 days, Seattle to Denver, $1,900, no shared rooms please",
  "origin": "Seattle",
  "destination": "Denver",
  "startDate": "2022-03-15",
  "days": 3,
  "people": 2,
  "budget": 1900,
  "constraints": {
    "roomType": "not shared room",
    "houseRule": "pets",
    "transportation": "no flight",
    "cuisines": ["Chinese", "Italian"]
  }
}
```

| Field | Rules |
|---|---|
| `origin`, `destination` | required, 2–60 characters. The destination can be a city or a US state |
| `startDate` | required, `YYYY-MM-DD`. The data covers dates in **2022** |
| `days` | required, whole number 1–7 |
| `people` | required, whole number 1–8 |
| `budget` | required, **whole dollars** for the whole group (no decimals) |
| `query` | optional, what the user typed (up to 1000 characters) |
| `constraints.roomType` | `entire room`, `private room`, `shared room` or `not shared room` |
| `constraints.houseRule` | something the guests need to be allowed: `parties`, `smoking`, `children under 10`, `pets` or `visitors` |
| `constraints.transportation` | `no flight` or `no self-driving` |
| `constraints.cuisines` | any of `Chinese`, `American`, `Italian`, `Mexican`, `Indian`, `Mediterranean`, `French` |
| `evalIdx` | only for evaluation runs: the TravelPlanner query number |

Any other field → 400.

**Rate limit:** each IP address can make 10 plans per minute (`PLAN_RATE_LIMIT` in `.env`). After that the API answers 429 with a `Retry-After` header (seconds to wait). Requests with the `X-Admin-Token` header skip the limit, so evaluation runs can send all 60 queries.

**201 response**

```json
{
  "_id": "6730c1f2a1b2c3d4e5f60718",
  "request": { "...": "the body you sent" },
  "status": "complete",
  "days": [
    {
      "day": 1,
      "currentCity": "from Seattle to Denver",
      "transportation": { "mode": "flight", "from": "Seattle", "to": "Denver", "flightNumber": "F3900111",
                          "depTime": "07:10", "arrTime": "10:35", "duration": "2 hours 25 minutes", "cost": 364 },
      "breakfast": null,
      "lunch": { "name": "Golden Dragon Kitchen", "city": "Denver", "cost": 48 },
      "dinner": { "name": "Trattoria Rossa", "city": "Denver", "cost": 82 },
      "attractions": [{ "name": "City Park", "city": "Denver" }],
      "accommodation": { "name": "Cozy Private Room in LoDo", "city": "Denver", "cost": 96 }
    },
    { "day": 2, "...": "..." },
    { "day": 3, "...": "..." }
  ],
  "totals": { "transportation": 716, "meals": 344, "accommodation": 192, "total": 1252 },
  "withinBudget": true,
  "notes": [],
  "planner": { "name": "placeholder-rules", "model": "none" },
  "durationMs": 12,
  "createdAt": "2026-11-10T18:00:00.000Z",
  "updatedAt": "2026-11-10T18:00:00.000Z"
}
```

- Every `cost` is the **total for the whole group** for that item. `totals` adds them all up.
- A meal, `transportation` or `accommodation` can be `null`. Show "–" for those. There's no stay on the last day.
- `transportation.mode` is `flight`, `self-driving` or `taxi`. Driving and taxi have `duration` and `distance` instead of flight details.
- `status: "partial"` means something couldn't be found, and `notes` says what.
- Once the real AI agent is plugged in, planning can take a while, so show a loading spinner.

### `GET /api/plans?page=1&limit=20`: trip history

Newest first. The items don't include `days`, to keep the list small.

```json
{ "items": [{ "_id": "...", "request": {}, "totals": {}, "withinBudget": true, "status": "complete", "createdAt": "..." }],
  "page": 1, "limit": 20, "total": 42 }
```

### `GET /api/plans/:id`: one plan

- Normally: the JSON above.
- With the header `Accept: text/csv`: a CSV file of the itinerary.
- With any other format, like XML: 406.

### `DELETE /api/plans/:id`

**Admin only:** send the header `X-Admin-Token: <ADMIN_TOKEN from .env>`.

204 (no body), or 404. 401 without the token, 403 if the server has no `ADMIN_TOKEN`.

### `GET /api/plans/export`

Every plan, one JSON object per line (`application/x-ndjson`), in the official TravelPlanner format for their scoring script.

---

## Searches (for forms, autocomplete and the agent)

All of these return `{ "items": [...], "count": 3 }`. `limit` is 20 by default (max 100).

| Endpoint | Required | Optional |
|---|---|---|
| `GET /api/cities` | – | `q` (first letters of the name, any case), `state` |
| `GET /api/search/flights` | `origin`, `destination`, `date` | `maxPrice` |
| `GET /api/search/accommodations` | `city` | `roomType`, `houseRule`, `maxPrice`, `minOccupancy`, `nights` |
| `GET /api/search/restaurants` | `city` | `cuisine`, `maxCost` |
| `GET /api/search/attractions` | `city` | – |
| `GET /api/search/distance` | `origin`, `destination` | – (returns one object, or 404) |

Results are cheapest first (attractions are A–Z). A missing or invalid parameter → 400. Each parameter must be a single text value, so `city[$ne]=x` or `q[]=a&q[]=b` → 400.

What the prices mean: a flight's `price` is per person; a stay's `price` is per night for the whole place (fits `maxOccupancy` guests); a restaurant's `avgCost` is per person.

---

## Evaluation

### `GET /api/eval`

Evaluation results for the dashboard, newest first.

### `POST /api/eval`

**Admin only:** send the header `X-Admin-Token: <ADMIN_TOKEN from .env>` (401 without it, 403 if the server has no `ADMIN_TOKEN`).

```json
{
  "label": "agent v1",
  "mode": "agent",
  "split": "validation",
  "queries": 60,
  "planner": { "name": "llm-agent", "model": "claude-haiku-5-5" },
  "metrics": { "deliveryRate": 1.0, "commonsenseMicro": 0.72, "commonsenseMacro": 0.2,
               "hardMicro": 0.45, "hardMacro": 0.3, "finalPassRate": 0.08,
               "hallucinationRate": 0.05, "latencyMedianMs": 21000, "latencyP95Ms": 48000,
               "costPer100Usd": 3.12, "avgRepairRounds": 1.4 },
  "perRule": { "Within budget": { "passed": 40, "total": 60 } },
  "byLevel": { "easy": { "queries": 20, "deliveryRate": 1, "finalPassRate": 0.2 } },
  "scoringErrors": [],
  "notes": "optional"
}
```

- `label`, `deliveryRate` and `finalPassRate` are required.
- `mode` is `agent` or `baseline`.
- Rates (including `hallucinationRate`) go from **0 to 1** (0.08 = 8%).
- Latency is in milliseconds, `costPer100Usd` is dollars per 100 plans. These can't be negative.
- Any metric can be `null` if there was no data for it.
- This is the same shape as the `summary` that `evaluation/score.py` writes, so it can be posted as it is.

---

## Health

`GET /api/health` → `{ "status": "ok", "database": "connected" }`, or 503 if MongoDB isn't connected.
