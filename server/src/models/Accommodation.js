const mongoose = require('mongoose');

const accommodationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    price: { type: Number, required: true }, 
    roomType: String, 
    houseRules: String, 
    minNights: Number,
    maxOccupancy: Number,
    rating: Number,
    city: { type: String, required: true },
  },
  { versionKey: false }
);

accommodationSchema.index({ city: 1 });

module.exports = mongoose.model('Accommodation', accommodationSchema);
