# Wayfinders

An AI travel planning app for our ITEC 4020 group project (Fall 2026, York University).

You type a trip request, such as "3 days in Denver for 2 people with a 1,900 dollar budget". An AI agent searches flights, places to stay, restaurants and attractions in our database, then gives back a day-by-day plan that stays within the budget.

**Live site (AWS EC2):** http://35.183.39.25:4000 (health check: http://35.183.39.25:4000/api/health)

## Team

| Name | Part |
|---|---|
| Niyoosha Tahami | Server and database |
| Mahsa Karami | Front end and evaluation |
| Md Yeasin Khan | AI agent |

## Tech we are using

- Front end: React
- Server: Node.js and Express
- Database: MongoDB (Mongoose)
- AI: a commercial LLM API with tool calling
- Deployment: AWS EC2
- Data and evaluation: the TravelPlanner benchmark (OSU NLP)

## How it works

1. The user fills in a trip form on the website.
2. The website sends the request to our Express server.
3. The AI agent calls search tools on the server (flights, hotels, restaurants, attractions, distances).
4. The server checks the plan, adds up the costs and saves it in MongoDB.
5. The website shows the plan.

## Status

- Server and database: done (Niyoosha)
- AI agent: done, Claude Haiku 5.5 with search tools, a rule checker and a repair loop (Yeasin)
- Front end: done, trip form, history, sample trip picker and Evaluation page (Mahsa)
- Evaluation: done, 60 TravelPlanner validation queries, agent vs baseline (Mahsa)
- AWS deployment: running on EC2 with Docker, database on MongoDB Atlas (real TravelPlanner data, flights from March 2022 only)

## Run the server

You need Node 20 and either a local MongoDB or an Atlas connection string.

```
cd server
npm install
cp .env.example .env    #fill in MONGO_URL and ADMIN_TOKEN
npm run import:sample
npm run dev
```

Then open http://localhost:4000/api/health. Run the tests with `npm test`.

The API is described in [server/docs/API.md](server/docs/API.md). To try it in Postman, import [docs/wayfinders.postman_collection.json](docs/wayfinders.postman_collection.json) and set `baseUrl`.

## Run the client

You need Node 20+.

```
cd client
npm install
npm run dev
```

Then open http://localhost:5173. The client calls the server at `http://localhost:4000` by default. To use the live EC2 server instead (PowerShell):

```
$env:VITE_API_URL="http://35.183.39.25:4000"; npm run dev
```

## Deploy on EC2

The `Dockerfile` at the top of the repo builds the React client and puts it in the server image, so one container runs both the website and the API. On the EC2 instance:

```
cd ~/wayfinders
git pull
docker build -t wayfinders-server .
docker rm -f wayfinders
docker run -d --name wayfinders --restart always -p 4000:4000 --env-file server/.env wayfinders-server
```

## Secrets

We never commit API keys or database passwords. They go in a `.env` file, which is in `.gitignore`.
