// Gives each test file its own temporary MongoDB with the sample data loaded.
// mongodb-memory-server downloads MongoDB the first time you run the tests (~100 MB).
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { importFolder } = require('../scripts/import-data');

let mongoServer;

async function startTestDatabase() {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
  await importFolder('data/sample');
}

async function stopTestDatabase() {
  await mongoose.disconnect();
  await mongoServer.stop();
}

// A valid trip request, used by many tests. Pass changes to override fields.
function validTrip(changes) {
  return {
    origin: 'Seattle',
    destination: 'Denver',
    startDate: '2022-03-15',
    days: 3,
    people: 2,
    budget: 1900,
    ...changes,
  };
}

module.exports = { startTestDatabase, stopTestDatabase, validTrip };
