# Contributions

Wayfinders, ITEC 4020 Fall 2026. Each person wrote their own part. The pull requests are listed so the GitHub history can be checked against this file.

## Niyoosha Tahami: server, database and deployment

- Express server: plans, search, cities, evaluation and health routes, JSON Schema validation and status codes
- MongoDB models, the repository layer, and the import script for the TravelPlanner data (plus `import:atlas`, which only keeps March 2022 flights so the data fits in free Atlas)
- Placeholder planner for Checkpoint 1 and the search tools the agent calls
- Security: admin token, query injection check, rate limit on `POST /api/plans`, body limits
- 55 server tests (Jest, Supertest), API docs and the Postman collection
- MongoDB Atlas setup, the Dockerfile (builds the React site into the server image, so one container serves the website and the API), and the deployment on EC2
- New evaluation fields (mode, hallucination rate, latency, cost) for Mahsa's results

Pull requests: #1 `server-side`, #3 `niyoosha/real-data`, #5 `niyoosha/rate-limit-and-eval-fields`, #7 `niyoosha/cleanup`, #8 `niyoosha/serve-website`

## Mahsa Karami: front end, AI agent integration and evaluation

- React client: trip form, plan view, History page, sample trip picker, error messages
- Evaluation page with the results table and the baseline vs agent chart
- AI agent integration (`server/src/agent/llmAgent.js`), built on Yeasin's first prototype: connected Claude to the database search tools, added the rule checker and repair loop, baseline mode, the per-request log (tokens, time, cost), and the fixes after the first evaluation run
- Test set: 60 TravelPlanner validation queries with labels (`evaluation/testset.json`)
- Scripts to run the test set in agent and baseline mode, score it with the official TravelPlanner checks, and save the results (`evaluation/`)
- Evaluation runs and scores

Pull requests: #2 `mahsa/frontend`, #4 `yeasinaiintregation` (agent integration commits), #6 `mahsa/evaluation`

Mahsa's commits show under two names, "Mahsa Karami" and "mahsakarami-dev". Both are her account.

## Md Yeasin Khan: AI agent prototype and Claude API setup

- First agent prototype with Claude (`AIagent/`): API connection, a tool-use loop with limits on rounds and tool calls and error results sent back to Claude, a flight search tool, a tool dispatcher and tests. The final agent in `server/src/agent/llmAgent.js` uses the same loop pattern.
- Set up the team's Anthropic API account: Console project, API key access for the team and the spending limit

Pull request: #4 `yeasinaiintregation`

## Use of AI tools

We used Claude to help write and review parts of the code and docs. Each of us read, tested and can explain our own part.
