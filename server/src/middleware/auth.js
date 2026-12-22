const jwt = require('jsonwebtoken');
const { User } = require('../models/repository');

const JWT_SECRET = process.env.JWT_SECRET || 'marketsignal_super_jwt_secret_dev_key_2026';

if (process.env.NODE_ENV === 'production' && !process.env.JWT_SECRET) {
  console.warn('⚠️ [Security] JWT_SECRET is not set in production! Set a strong random JWT_SECRET environment variable.');
}

const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Access denied. Please sign in to continue.' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, JWT_SECRET);

    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(401).json({ error: 'User associated with token no longer exists.' });
    }

    req.user = {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role
    };
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Invalid or expired authentication token.' });
  }
};

const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      const decoded = jwt.verify(token, JWT_SECRET);
      const user = await User.findById(decoded.id);
      if (user) {
        req.user = {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role
        };
      }
    }
  } catch (e) {
    // Continue unauthenticated
  }
  next();
};

const requireRole = (...allowedRoles) => (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required.' });
  }
  if (!allowedRoles.includes(req.user.role)) {
    return res.status(403).json({
      error: `Insufficient permissions. Required role: ${allowedRoles.join(' or ')}. Current role: ${req.user.role}.`
    });
  }
  next();
};

const protectInProd = (req, res, next) => {
  if (process.env.NODE_ENV === 'production') {
    return authenticate(req, res, next);
  }
  return optionalAuth(req, res, next);
};

module.exports = {
  authenticate,
  optionalAuth,
  protectInProd,
  requireRole,
  JWT_SECRET
};
