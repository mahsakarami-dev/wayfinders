// All database access for saved plans.
const mongoose = require('mongoose');
const Plan = require('../models/Plan');

async function create(data) {
  return Plan.create(data);
}

// Newest first, without the big "days" array.
async function list({ page, limit }) {
  const items = await Plan.find()
    .sort({ createdAt: -1, _id: -1 })
    .skip((page - 1) * limit)
    .limit(limit)
    .select('-days');
  const total = await Plan.countDocuments();
  return { items, total };
}

// Oldest first, for the evaluation export.
async function listAll() {
  return Plan.find().sort({ createdAt: 1, _id: 1 });
}

// Returns null if the id is invalid or not found.
async function findById(id) {
  if (!mongoose.isValidObjectId(id)) return null;
  return Plan.findById(id);
}

// Returns the deleted plan, or null if it wasn't there.
async function deleteById(id) {
  if (!mongoose.isValidObjectId(id)) return null;
  return Plan.findByIdAndDelete(id);
}

module.exports = { create, list, listAll, findById, deleteById };
