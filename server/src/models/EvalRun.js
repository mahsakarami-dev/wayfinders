const mongoose = require('mongoose');

const evalRunSchema = new mongoose.Schema(
  {
    label: { type: String, required: true },
    mode: String, // "agent" or "baseline"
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
      hallucinationRate: Number,
      latencyMedianMs: Number,
      latencyP95Ms: Number,
      costPer100Usd: Number,
      avgRepairRounds: Number,
    },
    perRule: Object,
    byLevel: Object,
    scoringErrors: Array,
    notes: String,
  },
  { versionKey: false, timestamps: true }
);

module.exports = mongoose.model('EvalRun', evalRunSchema);
