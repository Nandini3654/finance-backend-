// src/middleware/errorHandler.js
// Centralised Express error handler — must be registered LAST in app.js.

/* eslint-disable no-unused-vars */
function errorHandler(err, req, res, next) {
  // SQLite unique-constraint violation
  if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
    return res.status(409).json({
      success: false,
      error: 'A record with that value already exists.',
    });
  }

  // SQLite foreign-key violation
  if (err.code === 'SQLITE_CONSTRAINT_FOREIGNKEY') {
    return res.status(400).json({
      success: false,
      error: 'Referenced resource does not exist.',
    });
  }

  console.error('[ERROR]', err);

  const status = err.status || err.statusCode || 500;
  const message = status < 500 ? err.message : 'Internal server error.';

  return res.status(status).json({ success: false, error: message });
}

module.exports = { errorHandler };
