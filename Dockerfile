# Builds the React client, then runs the Express server, which also sends the website.
# Build from the top of the repo: docker build -t wayfinders-server .

# 1. build the client
FROM node:22-alpine AS client
WORKDIR /client
COPY client/package.json client/package-lock.json ./
RUN npm ci
COPY client ./
# empty = the website calls the API on the same site
ENV VITE_API_URL=""
RUN npm run build

# 2. the server
FROM node:20-alpine
WORKDIR /app

# install packages first so docker can cache this step
COPY server/package.json server/package-lock.json ./
RUN npm ci --omit=dev

COPY server/src ./src
COPY server/scripts ./scripts
COPY server/data ./data
COPY --from=client /client/dist ./public

ENV NODE_ENV=production
EXPOSE 4000

CMD ["npm", "start"]
