# Wayfinders

An AI travel planning app for our ITEC 4020 group project (Fall 2026, York University).

You type a trip request, such as "3 days in Denver for 2 people with a 1,900 dollar budget". An AI agent searches flights, places to stay, restaurants and attractions in our database, then gives back a day-by-day plan that stays within the budget.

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

- Server and database: in progress (branch `server-side`)
- AI agent: 
- Front end: not started (Mahsa)
- Evaluation: not started (Mahsa). Plan: 60 test queries from TravelPlanner
- AWS deployment: 

## Run the server

## Secrets

We never commit API keys or database passwords. They go in a `.env` file, which is in `.gitignore`.
