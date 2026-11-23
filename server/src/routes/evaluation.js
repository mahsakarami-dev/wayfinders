// /api/eval: evaluation results for the dashboard.
// The evaluation script runs the official scorer, then POSTs the numbers here.
const express = require('express');
const evalRepository = require('../repositories/evalRepository');
const validate = require('../validation/validate');
const requireAdmin = require('../middleware/requireAdmin');

const router = express.Router();

// GET /api/eval -> newest first
router.get('/', async (req, res, next) => {
  try {
    const runs = await evalRepository.listNewest();
    res.json({ items: runs, count: runs.length });
  } catch (err) {
    next(err);
  }
});

// POST /api/eval -> 201 Created (admin only)
router.post('/', requireAdmin, async (req, res, next) => {
  if (!req.is('application/json')) {
    return res.status(415).json({ error: 'Send the body as JSON (Content-Type: application/json)' });
  }

  const errors = validate('evalRun', req.body);
  if (errors) {
    return res.status(400).json({ error: 'Invalid evaluation result', details: errors });
  }

  try {
    const run = await evalRepository.create(req.body);
    res.status(201).json(run);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
