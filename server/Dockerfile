FROM node:20-alpine

WORKDIR /app

# install packages first so docker can cache this step
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY src ./src
COPY scripts ./scripts
COPY data ./data

ENV NODE_ENV=production
EXPOSE 4000

CMD ["npm", "start"]
