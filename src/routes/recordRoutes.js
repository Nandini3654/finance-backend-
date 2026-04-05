// src/routes/recordRoutes.js
const express = require('express');
const { body, param, query } = require('express-validator');
const {
  listRecords,
  getRecord,
  createRecord,
  updateRecord,
  deleteRecord,
} = require('../controllers/recordController');
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

const router = express.Router();

const VALID_TYPES = ['income', 'expense'];

// All record endpoints need at minimum a valid token
router.use(authenticate);

// GET /api/records  — viewer, analyst, admin
router.get(
  '/',
  [
    query('type').optional().isIn(VALID_TYPES),
    query('category').optional().trim(),
    query('dateFrom').optional().isISO8601().withMessage('dateFrom must be YYYY-MM-DD.'),
    query('dateTo').optional().isISO8601().withMessage('dateTo must be YYYY-MM-DD.'),
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
  ],
  validate,
  listRecords
);

// GET /api/records/:id  — viewer, analyst, admin
router.get(
  '/:id',
  [param('id').isUUID().withMessage('Invalid record ID.')],
  validate,
  getRecord
);

// POST /api/records  — analyst, admin only
router.post(
  '/',
  authorize('analyst', 'admin'),
  [
    body('amount')
      .isFloat({ gt: 0 })
      .withMessage('Amount must be a positive number.'),
    body('type')
      .isIn(VALID_TYPES)
      .withMessage(`Type must be one of: ${VALID_TYPES.join(', ')}.`),
    body('category').trim().notEmpty().withMessage('Category is required.'),
    body('date').isISO8601().withMessage('Date must be in YYYY-MM-DD format.'),
    body('notes').optional().isString(),
  ],
  validate,
  createRecord
);

// PATCH /api/records/:id  — analyst, admin only
router.patch(
  '/:id',
  authorize('analyst', 'admin'),
  [
    param('id').isUUID().withMessage('Invalid record ID.'),
    body('amount').optional().isFloat({ gt: 0 }).withMessage('Amount must be positive.'),
    body('type').optional().isIn(VALID_TYPES),
    body('category').optional().trim().notEmpty(),
    body('date').optional().isISO8601(),
    body('notes').optional().isString(),
  ],
  validate,
  updateRecord
);

// DELETE /api/records/:id  — admin only (soft delete)
router.delete(
  '/:id',
  authorize('admin'),
  [param('id').isUUID().withMessage('Invalid record ID.')],
  validate,
  deleteRecord
);

module.exports = router;
