// src/app.js
const express = require('express');
const cors    = require('cors');
const morgan  = require('morgan');
const rateLimit = require('express-rate-limit');

const { initDB }        = require('./config/database');
const authRoutes        = require('./routes/authRoutes');
const userRoutes        = require('./routes/userRoutes');
const recordRoutes      = require('./routes/recordRoutes');
const dashboardRoutes   = require('./routes/dashboardRoutes');
const { errorHandler }  = require('./middleware/errorHandler');

// ─── initialise DB ───────────────────────────────────────────────────────────
initDB();

// ─── app setup ───────────────────────────────────────────────────────────────
const app = express();

app.use(cors());
app.use(express.json());

if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// Global rate limit: 200 requests per 15 minutes per IP
app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 200,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, error: 'Too many requests, please try again later.' },
  })
);

// ─── routes ──────────────────────────────────────────────────────────────────
app.use('/api/auth',      authRoutes);
app.use('/api/users',     userRoutes);
app.use('/api/records',   recordRoutes);
app.use('/api/dashboard', dashboardRoutes);

// Health check
app.get('/health', (_req, res) => res.json({ status: 'ok', timestamp: new Date().toISOString() }));

// 404 catch-all
app.use((_req, res) => res.status(404).json({ success: false, error: 'Route not found.' }));

// Central error handler (must be last)
app.use(errorHandler);

// ─── start ───────────────────────────────────────────────────────────────────
if (require.main === module) {
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => {
    console.log(`🚀  Finance backend running on http://localhost:${PORT}`);
    console.log(`    Run "npm run seed" to populate demo data.`);
  });
}

module.exports = app;
