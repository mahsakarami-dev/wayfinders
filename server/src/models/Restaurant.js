const mongoose = require('mongoose');

const restaurantSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    avgCost: { type: Number, required: true },
    cuisines: [String],
    rating: Number,
    city: { type: String, required: true },
  },
  { versionKey: false }
);

restaurantSchema.index({ city: 1 });

module.exports = mongoose.model('Restaurant', restaurantSchema);
