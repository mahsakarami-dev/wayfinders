// Only lets the request through if it has the X-Admin-Token header from .env.
function requireAdmin(req, res, next) {
  if (!process.env.ADMIN_TOKEN) {
    return res.status(403).json({ error: 'This route is turned off' });
  }
  if (req.get('X-Admin-Token') !== process.env.ADMIN_TOKEN) {
    return res.status(401).json({ error: 'Missing or wrong X-Admin-Token header' });
  }
  next();
}

module.exports = requireAdmin;
