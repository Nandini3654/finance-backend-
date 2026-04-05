// src/middleware/validate.js
// Thin wrapper around express-validator's validationResult.
// Import this + the desired check() chains from express-validator in each route file.

const { validationResult } = require('express-validator');

function validate(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).json({
      success: false,
      error: 'Validation failed.',
      details: errors.array().map(({ path, msg }) => ({ field: path, message: msg })),
    });
  }
  next();
}

module.exports = { validate };
