const mongoose = require('mongoose');

const evalRunSchema = new mongoose.Schema(
  {
    label: { type: String, required: true }, 
    split: { type: String, default: 'validation' },
    queries: Number,
    planner: { name: String, model: String },
    metrics: {
      deliveryRate: Number,
      commonsenseMicro: Number,
      commonsenseMacro: Number,
      hardMicro: Number,
      hardMacro: Number,
      finalPassRate: Number,
    },
    byLevel: Object,
    notes: String,
  },
  { versionKey: false, timestamps: true }
);

module.exports = mongoose.model('EvalRun', evalRunSchema);
