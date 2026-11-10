const mongoose = require('mongoose');

const distanceSchema = new mongoose.Schema(
  {
    origin: { type: String, required: true },
    destination: { type: String, required: true },
    duration: String, 
    distanceText: String, 
    distanceKm: Number, 
  },
  { versionKey: false }
);

distanceSchema.index({ origin: 1, destination: 1 });

module.exports = mongoose.model('Distance', distanceSchema);
