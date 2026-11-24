// Starts the server: npm run dev (restarts on save) or npm start.
require('dotenv').config(); // load settings from .env first

const mongoose = require('mongoose');
const app = require('./app');

const PORT = process.env.PORT || 4000;
const MONGO_URL = process.env.MONGO_URL || 'mongodb://127.0.0.1:27017/wayfinders';

async function start() {
  try {
    await mongoose.connect(MONGO_URL);
    console.log('Connected to MongoDB');

    app.listen(PORT, () => {
      console.log(`Wayfinders API running at http://localhost:${PORT}/api/health`);
    });
  } catch (err) {
    console.error('Could not connect to MongoDB:', err.message);
    console.error('Is MongoDB running, and is MONGO_URL in your .env file correct?');
    process.exit(1);
  }
}

start();
