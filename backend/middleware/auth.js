const jwt = require('jsonwebtoken');

// Middleware to authenticate requests using Bearer token
const authenticate = (req, res, next) => {
  const auth = req.headers.authorization;
  if (!auth) return res.status(401).json({ message: 'Missing auth' });
  const token = auth.split(' ')[1];
  try {
    // Use the same default as authController (when JWT_SECRET is not set)
    const secret = process.env.JWT_SECRET || 'your-secret-key';
    const decoded = jwt.verify(token, secret);
    // normalize fields (controllers may expect id or _id)
    const userId = decoded.userId || decoded.id || decoded._id;
    req.user = {
      id: userId,
      _id: userId,
      role: decoded.role || decoded.userRole
    };
    next();
  } catch (err) {
    res.status(401).json({ message: 'Invalid token' });
  }
};

// Simple isAdmin guard
const isAdmin = (req, res, next) => {
  if (!req.user) return res.status(401).json({ message: 'Missing auth' });
  if (req.user.role !== 'admin') return res.status(403).json({ message: 'Forbidden' });
  next();
};

module.exports = { authenticate, isAdmin };
