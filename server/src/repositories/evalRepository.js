// All database access for evaluation results.
const EvalRun = require('../models/EvalRun');

async function create(data) {
  return EvalRun.create(data);
}

// Newest first.
async function listNewest(limit = 100) {
  return EvalRun.find().sort({ createdAt: -1, _id: -1 }).limit(limit);
}

module.exports = { create, listNewest };
