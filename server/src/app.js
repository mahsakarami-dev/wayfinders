// The Express app: middleware, routes and error handling.
// (server.js connects to MongoDB and starts it. The tests use this file directly.)
const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');

const plansRouter = require('./routes/plans');
const searchRouter = require('./routes/search');
const evaluationRouter = require('./routes/evaluation');

const app = express();

// Let the React app (another port) call this API.
app.use(cors({ origin: process.env.CORS_ORIGIN || 'http://localhost:5173' }));

// Read JSON bodies into req.body. The limit stops a huge body from using up memory.
app.use(express.json({ limit: '100kb' }));

// Health check: is the server up, and is MongoDB connected?
app.get('/api/health', (req, res) => {
  const connected = mongoose.connection.readyState === 1;
  if (connected) {
    res.json({ status: 'ok', database: 'connected' });
  } else {
    res.status(503).json({ status: 'error', database: 'not connected' });
  }
});

app.use('/api/plans', plansRouter);
app.use('/api/eval', evaluationRouter);
app.use('/api', searchRouter);

// 404 for any /api route we don't have.
app.use('/api', (req, res) => {
  res.status(404).json({ error: `No route for ${req.method} ${req.originalUrl}` });
});

// The built React app (only on EC2, the Dockerfile puts it in server/public).
const publicDir = path.join(__dirname, '..', 'public');
if (fs.existsSync(publicDir)) {
  app.use(express.static(publicDir));
  app.get('*', (req, res) => res.sendFile(path.join(publicDir, 'index.html')));
}

// Error handler: Express sends errors here (it's the one with 4 parameters).
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'The request body is not valid JSON' });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'The request body is too large' });
  }
  if (process.env.NODE_ENV !== 'test') console.error(err);
  // Never send the real error details to the client.
  res.status(500).json({ error: 'Something went wrong on the server' });
});

module.exports = app;
