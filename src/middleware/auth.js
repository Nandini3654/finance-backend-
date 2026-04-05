// src/middleware/auth.js
// JWT-based authentication + role-based access control.
//
// Usage:
//   router.get('/protected', authenticate, authorize('admin', 'analyst'), handler)
//
// authenticate  → verifies the Bearer token and attaches req.user
// authorize     → checks that req.user.role is one of the allowed roles

const jwt = require('jsonwebtoken');
const { findById } = require('../models/userModel');

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-in-production';

// ─── authenticate ────────────────────────────────────────────────────────────

function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      error: 'Authentication required. Provide a Bearer token.',
    });
  }

  const token = authHeader.split(' ')[1];

  try {
    const payload = jwt.verify(token, JWT_SECRET);

    // Reload user from DB so status/role changes take effect immediately
    const user = findById(payload.id);

    if (!user) {
      return res.status(401).json({ success: false, error: 'User not found.' });
    }

    if (user.status === 'inactive') {
      return res.status(403).json({ success: false, error: 'Account is inactive.' });
    }

    req.user = user;
    next();
  } catch (err) {
    const message =
      err.name === 'TokenExpiredError' ? 'Token has expired.' : 'Invalid token.';
    return res.status(401).json({ success: false, error: message });
  }
}

// ─── authorize ───────────────────────────────────────────────────────────────

/**
 * Returns middleware that allows only users whose role is in `roles`.
 * Call AFTER authenticate.
 *
 * Role hierarchy:  viewer < analyst < admin
 */
function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, error: 'Not authenticated.' });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        error: `Access denied. Required role(s): ${roles.join(', ')}. Your role: ${req.user.role}.`,
      });
    }

    next();
  };
}

// ─── helpers ─────────────────────────────────────────────────────────────────

function generateToken(user) {
  return jwt.sign(
    { id: user.id, role: user.role },
    JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
  );
}

module.exports = { authenticate, authorize, generateToken };
