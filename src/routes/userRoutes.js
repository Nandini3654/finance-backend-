// src/routes/userRoutes.js
const express = require('express');
const { body, param, query } = require('express-validator');
const { listUsers, getUser, updateUser, deleteUser } = require('../controllers/userController');
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

const router = express.Router();

// All user-management endpoints require admin
router.use(authenticate, authorize('admin'));

// GET /api/users
router.get(
  '/',
  [query('status').optional().isIn(['active', 'inactive'])],
  validate,
  listUsers
);

// GET /api/users/:id
router.get(
  '/:id',
  [param('id').isUUID().withMessage('Invalid user ID.')],
  validate,
  getUser
);

// PATCH /api/users/:id
router.patch(
  '/:id',
  [
    param('id').isUUID().withMessage('Invalid user ID.'),
    body('name').optional().trim().notEmpty().withMessage('Name cannot be blank.'),
    body('role')
      .optional()
      .isIn(['viewer', 'analyst', 'admin'])
      .withMessage('Role must be viewer, analyst, or admin.'),
    body('status')
      .optional()
      .isIn(['active', 'inactive'])
      .withMessage('Status must be active or inactive.'),
  ],
  validate,
  updateUser
);

// DELETE /api/users/:id
router.delete(
  '/:id',
  [param('id').isUUID().withMessage('Invalid user ID.')],
  validate,
  deleteUser
);

module.exports = router;
