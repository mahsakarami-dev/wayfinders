const mongoose = require('mongoose');

const flightSchema = new mongoose.Schema(
  {
    flightNumber: { type: String, required: true },
    price: { type: Number, required: true },
    depTime: String,
    arrTime: String,
    duration: String,
    date: { type: String, required: true },
    origin: { type: String, required: true },
    destination: { type: String, required: true },
    distanceMiles: Number,
  },
  { versionKey: false }
);

flightSchema.index({ origin: 1, destination: 1, date: 1 });

module.exports = mongoose.model('Flight', flightSchema);
