const mongoose = require('mongoose');

const attractionSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    lat: Number,
    lng: Number,
    address: String,
    phone: String,
    website: String,
    city: { type: String, required: true },
  },
  { versionKey: false }
);

attractionSchema.index({ city: 1 });

module.exports = mongoose.model('Attraction', attractionSchema);
