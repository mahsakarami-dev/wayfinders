// /api/plans: create, list, read, delete and export trip plans.
const express = require('express');
const plansRepository = require('../repositories/plansRepository');
const validate = require('../validation/validate');
const requireAdmin = require('../middleware/requireAdmin');
const rateLimit = require('../middleware/rateLimit');
const planner = require('../agent');
const { tools } = require('../agent/tools');
const { calculateTotals } = require('../utils/costs');
const { toEvaluationRecord, toCsv } = require('../utils/exportFormats');

const router = express.Router();

// POST /api/plans -> 201 Created + the new plan (429 if one IP sends too many)
router.post('/', rateLimit, async (req, res, next) => {
  // 415: we can only read JSON bodies.
  if (!req.is('application/json')) {
    return res.status(415).json({ error: 'Send the body as JSON (Content-Type: application/json)' });
  }

  // 400: check the request before trusting it.
  const requestErrors = validate('planRequest', req.body);
  if (requestErrors) {
    return res.status(400).json({ error: 'Invalid trip request', details: requestErrors });
  }

  // Ask the planner (the AI agent) for a plan.
  const startTime = Date.now();
  let result;
  try {
    result = await planner.planTrip(req.body, tools);
  } catch (err) {
    // The planner usually calls an outside AI service, so if it fails that's a
    // 502 Bad Gateway, not a bug in our server (500).
    if (process.env.NODE_ENV !== 'test') console.error('Planner failed:', err.message);
    return res.status(502).json({ error: 'The trip planner could not make a plan. Please try again.' });
  }

  // Don't trust the AI's answer blindly either: check its format before saving.
  const planErrors = validate('agentPlan', result);
  if (planErrors) {
    return res.status(502).json({ error: 'The trip planner returned a plan in the wrong format', details: planErrors });
  }

  try {
    const totals = calculateTotals(result.days);
    const plan = await plansRepository.create({
      request: req.body,
      status: result.status || 'complete',
      days: result.days,
      totals: totals,
      withinBudget: totals.total <= req.body.budget,
      notes: result.notes || [],
      planner: result.planner,
      durationMs: Date.now() - startTime,
      log: result.log,
    });
    res.status(201).location('/api/plans/' + plan._id).json(plan);
  } catch (err) {
    next(err); // goes to the error handler in app.js (500)
  }
});

// GET /api/plans?page=1&limit=20 -> newest first, without the day-by-day detail
router.get('/', async (req, res, next) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 20));

  try {
    const { items, total } = await plansRepository.list({ page, limit });
    res.json({ items: items, page: page, limit: limit, total: total });
  } catch (err) {
    next(err);
  }
});

// GET /api/plans/export -> every plan, one JSON object per line (NDJSON), in the
// official TravelPlanner format so the evaluation script can score them.
// (This route must come BEFORE /:id, or Express would think "export" is an id.)
router.get('/export', async (req, res, next) => {
  try {
    const plans = await plansRepository.listAll();
    let text = '';
    plans.forEach((plan, i) => {
      text += JSON.stringify(toEvaluationRecord(plan, i + 1)) + '\n';
    });
    res.attachment('wayfinders-plans.jsonl');
    res.type('application/x-ndjson').send(text);
  } catch (err) {
    next(err);
  }
});

// GET /api/plans/:id -> JSON, or CSV if the client sends "Accept: text/csv"
router.get('/:id', async (req, res, next) => {
  try {
    const plan = await plansRepository.findById(req.params.id);
    if (!plan) {
      return res.status(404).json({ error: 'Plan not found' });
    }

    // Content negotiation (Lecture 04): answer in the format the client asked for.
    res.format({
      'application/json': () => res.json(plan),
      'text/csv': () => {
        res.attachment('plan-' + plan._id + '.csv');
        res.send(toCsv(plan));
      },
      default: () => res.status(406).json({ error: 'We can send this plan as application/json or text/csv' }),
    });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/plans/:id -> 204 No Content (admin only)
router.delete('/:id', requireAdmin, async (req, res, next) => {
  try {
    const deleted = await plansRepository.deleteById(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Plan not found' });
    }
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

module.exports = router;
