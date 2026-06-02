export function requireAuth(req, res, next) {
  if (!req.session.user) {
    return res.status(401).json({ message: 'Please login to continue.' });
  }
  return next();
}

export function noStore(_req, res, next) {
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.set('Pragma', 'no-cache');
  res.set('Expires', '0');
  next();
}
