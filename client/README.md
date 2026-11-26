# Wayfinders client (React + Vite)

The front end for Wayfinders. Owner: Mahsa Karami.

Checkpoint 1: a trip form that sends `POST /api/plans` with `fetch` and shows the plan (one card per day, total vs budget) without reloading the page.

## Run it

You need Node 20+ and the server running (see `../server/README.md`).

```
cd client
npm install
npm run dev
```

Open http://localhost:5173.

By default the app calls the server at `http://localhost:4000`. To use another server (for example the EC2 one), start it like this in PowerShell:

```
$env:VITE_API_URL="http://35.183.39.25:4000"; npm run dev
```

The server only accepts requests from the address in its `CORS_ORIGIN` setting (default `http://localhost:5173`).
