// Limits how many requests one IP address can make per minute.
// Requests with the right X-Admin-Token skip the limit (for evaluation runs).
// Counts are kept in memory, so they reset when the server restarts.
const WINDOW_MS = 60 * 1000;

let counts = new Map(); // ip -> number of requests in this minute
let windowStart = Date.now();

function rateLimit(req, res, next) {
  if (process.env.ADMIN_TOKEN && req.get('X-Admin-Token') === process.env.ADMIN_TOKEN) {
    return next();
  }

  // new minute: start counting again
  if (Date.now() - windowStart >= WINDOW_MS) {
    counts = new Map();
    windowStart = Date.now();
  }

  const max = Number(process.env.PLAN_RATE_LIMIT) || 10;
  const count = (counts.get(req.ip) || 0) + 1;
  counts.set(req.ip, count);

  if (count > max) {
    const secondsLeft = Math.ceil((windowStart + WINDOW_MS - Date.now()) / 1000);
    res.set('Retry-After', String(secondsLeft));
    return res.status(429).json({ error: `Too many trip plans. Try again in ${secondsLeft} seconds.` });
  }
  next();
}

module.exports = rateLimit;
