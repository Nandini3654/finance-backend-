// src/controllers/userController.js
const userModel = require('../models/userModel');

// GET /api/users
function listUsers(req, res, next) {
  try {
    const { status } = req.query;
    const users = userModel.findAll(status ? { status } : {});
    return res.json({ success: true, data: users });
  } catch (err) {
    next(err);
  }
}

// GET /api/users/:id
function getUser(req, res, next) {
  try {
    const user = userModel.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found.' });
    }
    return res.json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
}

// PATCH /api/users/:id
function updateUser(req, res, next) {
  try {
    const target = userModel.findById(req.params.id);
    if (!target) {
      return res.status(404).json({ success: false, error: 'User not found.' });
    }

    // Prevent an admin from demoting themselves accidentally
    if (req.params.id === req.user.id && req.body.role && req.body.role !== 'admin') {
      return res.status(400).json({
        success: false,
        error: 'Admins cannot change their own role.',
      });
    }

    const updated = userModel.update(req.params.id, req.body);
    return res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/users/:id
function deleteUser(req, res, next) {
  try {
    if (req.params.id === req.user.id) {
      return res.status(400).json({ success: false, error: 'Cannot delete your own account.' });
    }

    const target = userModel.findById(req.params.id);
    if (!target) {
      return res.status(404).json({ success: false, error: 'User not found.' });
    }

    userModel.remove(req.params.id);
    return res.json({ success: true, message: 'User deleted.' });
  } catch (err) {
    next(err);
  }
}

module.exports = { listUsers, getUser, updateUser, deleteUser };
