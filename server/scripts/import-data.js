// Loads the TravelPlanner database (CSV files) into MongoDB.
//
//   npm run import:sample    the small sample in data/sample (a few seconds)
//   npm run import:full      the full database in ../database (a few minutes)
//   npm run import:atlas     full database but only March 2022 flights (fits in free Atlas)
//
// Each import deletes the old data first so that it is safe to run again.
require('dotenv').config();

const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const { parse } = require('csv-parse');

const Flight = require('../src/models/Flight');
const Accommodation = require('../src/models/Accommodation');
const Restaurant = require('../src/models/Restaurant');
const Attraction = require('../src/models/Attraction');
const Distance = require('../src/models/Distance');
const City = require('../src/models/City');

// Turns text like "1,234" or "$12" into a number (or null if it's empty).
function toNumber(text) {
  if (text === undefined || text === null || text === '') return null;
  const number = Number(String(text).replace(/[$,]/g, ''));
  return isNaN(number) ? null : number;
}

// For each file: where it is, which model it goes into, and how to turn one CSV row (with the dataset's column names) into one of our documents.
// A row missing important values returns null and is skipped.
const FILES = [
  {
    file: 'flights/clean_Flights_2022.csv',
    model: Flight,
    convert: (row) => {
      if (!row['Flight Number'] || !row.OriginCityName || !row.DestCityName || !row.FlightDate) return null;
      if (toNumber(row.Price) === null) return null;
      return {
        flightNumber: row['Flight Number'],
        price: toNumber(row.Price),
        depTime: row.DepTime,
        arrTime: row.ArrTime,
        duration: row.ActualElapsedTime,
        date: row.FlightDate,
        origin: row.OriginCityName,
        destination: row.DestCityName,
        distanceMiles: toNumber(row.Distance),
      };
    },
  },
  {
    file: 'accommodations/clean_accommodations_2022.csv',
    model: Accommodation,
    convert: (row) => {
      if (!row.NAME || !row.city || toNumber(row.price) === null) return null;
      return {
        name: row.NAME,
        price: toNumber(row.price),
        roomType: row['room type'],
        houseRules: row.house_rules || '',
        minNights: toNumber(row['minimum nights']),
        maxOccupancy: toNumber(row['maximum occupancy']),
        rating: toNumber(row['review rate number']),
        city: row.city,
      };
    },
  },
  {
    file: 'restaurants/clean_restaurant_2022.csv',
    model: Restaurant,
    convert: (row) => {
      if (!row.Name || !row.City || toNumber(row['Average Cost']) === null) return null;
      return {
        name: row.Name,
        avgCost: toNumber(row['Average Cost']),
        // "Chinese, Cafe" -> ["Chinese", "Cafe"]
        cuisines: (row.Cuisines || '').split(',').map((c) => c.trim()).filter((c) => c !== ''),
        rating: toNumber(row['Aggregate Rating']),
        city: row.City,
      };
    },
  },
  {
    file: 'attractions/attractions.csv',
    model: Attraction,
    convert: (row) => {
      if (!row.Name || !row.City) return null;
      return {
        name: row.Name,
        lat: toNumber(row.Latitude),
        lng: toNumber(row.Longitude),
        address: row.Address,
        phone: row.Phone,
        website: row.Website,
        city: row.City,
      };
    },
  },
  {
    file: 'googleDistanceMatrix/distance.csv',
    model: Distance,
    convert: (row) => {
      if (!row.origin || !row.destination) return null;
      return {
        origin: row.origin,
        destination: row.destination,
        duration: row.duration,
        distanceText: row.distance,
        distanceKm: toNumber((row.distance || '').replace('km', '')), // "2,108 km" -> 2108
      };
    },
  },
];

// Reads a CSV file row by row and saves it in batches of 5,000.
async function importCsv(filePath, model, convert) {
  const rows = fs.createReadStream(filePath).pipe(
    parse({ columns: true, skip_empty_lines: true, trim: true, bom: true, relax_quotes: true })
  );

  let batch = [];
  let saved = 0;
  let skipped = 0;

  for await (const row of rows) {
    const doc = convert(row);
    if (doc === null) {
      skipped++;
      continue;
    }
    batch.push(doc);

    if (batch.length === 5000) {
      await model.insertMany(batch);
      saved += batch.length;
      batch = [];
    }
  }

  if (batch.length > 0) {
    await model.insertMany(batch);
    saved += batch.length;
  }
  return { saved, skipped };
}

// The cities file isn't a CSV: each line is "City<TAB>State".
async function importCities(filePath) {
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
  const cities = [];
  for (const line of lines) {
    const parts = line.split('\t');
    if (parts.length === 2 && parts[0].trim() && parts[1].trim()) {
      cities.push({ name: parts[0].trim(), state: parts[1].trim() });
    }
  }
  await City.insertMany(cities);
  return { saved: cities.length, skipped: 0 };
}

// Imports every file in a database folder. Also used by the tests.
// flightMonth (like "2022-03") keeps only flights from that month.
async function importFolder(folder, log = () => {}, flightMonth = null) {
  for (const item of FILES) {
    const filePath = path.join(folder, item.file);
    if (!fs.existsSync(filePath)) {
      log(`  ${item.file}: not found, skipped`);
      continue;
    }
    let convert = item.convert;
    if (item.model === Flight && flightMonth) {
      convert = (row) => {
        const doc = item.convert(row);
        return doc && doc.date.startsWith(flightMonth) ? doc : null;
      };
    }
    await item.model.deleteMany({}); // remove the old data first
    const result = await importCsv(filePath, item.model, convert);
    log(`  ${item.file}: ${result.saved} saved` + (result.skipped ? `, ${result.skipped} rows skipped` : ''));
  }

  const citiesPath = path.join(folder, 'background/citySet_with_states.txt');
  if (fs.existsSync(citiesPath)) {
    await City.deleteMany({});
    const result = await importCities(citiesPath);
    log(`  cities: ${result.saved} saved`);
  }
}

async function main() {
  // From the command line: node scripts/import-data.js <folder> [flight month]
  const folder = path.resolve(process.argv[2] || 'data/sample');
  const flightMonth = process.argv[3] || null;
  if (!fs.existsSync(folder)) {
    console.error('Folder not found: ' + folder);
    console.error('Download the TravelPlanner database (see README) or give the right folder.');
    process.exit(1);
  }

  const mongoUrl = process.env.MONGO_URL || 'mongodb://127.0.0.1:27017/wayfinders';
  try {
    await mongoose.connect(mongoUrl);
    console.log('Importing from ' + folder + (flightMonth ? ' (flights from ' + flightMonth + ' only)' : ''));
    await importFolder(folder, console.log, flightMonth);
    await mongoose.connection.syncIndexes(); // build the indexes from the models
    console.log('Done!');
  } catch (err) {
    console.error('Import failed:', err.message);
  } finally {
    await mongoose.disconnect();
  }
}

// Only run main() when this file is started from the command line, not when the tests "require" it to use importFolder.
if (require.main === module) {
  main();
}

module.exports = { importFolder };
