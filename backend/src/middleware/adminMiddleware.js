function adminMiddleware(req, res, next) {
  if (!req.userId || !req.authUser) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  if (req.authUser.isActive === false) {
    return res.status(403).json({ error: 'Admin account is deactivated' });
  }
  if (req.authUser.role !== 'admin') {
    return res.status(403).json({ error: 'Access denied. Admin privileges required.' });
  }
  next();
}

module.exports = adminMiddleware;
