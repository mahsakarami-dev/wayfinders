const mongoose = require('mongoose');

const citySchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    state: { type: String, required: true },
  },
  { versionKey: false }
);

citySchema.index({ name: 1 });
citySchema.index({ state: 1 });

module.exports = mongoose.model('City', citySchema);
