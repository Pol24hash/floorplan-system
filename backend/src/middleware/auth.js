// If ACCESS_CODE is set, every /api request must send it. If not set (local use), everything is open.
export function requireCode(req, res, next) {
  const code = process.env.ACCESS_CODE;
  if (!code || req.get('x-access-code') === code) return next();
  res.status(401).json({ error: 'Wrong or missing access code.' });
}
