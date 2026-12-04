const mongoose = require('mongoose');

const planSchema = new mongoose.Schema(
  {
    request: { type: Object, required: true },
    status: { type: String, enum: ['complete', 'partial'], default: 'complete' },
    days: { type: Array, required: true },
    totals: {
      transportation: Number,
      meals: Number,
      accommodation: Number,
      total: Number,
    },
    withinBudget: Boolean,
    notes: [String],
    planner: { name: String, model: String },
    durationMs: Number,
    log: Object,
  },
  { versionKey: false, timestamps: true }
);

module.exports = mongoose.model('Plan', planSchema);
