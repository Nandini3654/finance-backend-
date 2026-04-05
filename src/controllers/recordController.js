// src/controllers/recordController.js
const recordModel = require('../models/recordModel');

// GET /api/records
function listRecords(req, res, next) {
  try {
    const { type, category, dateFrom, dateTo, page = 1, limit = 20 } = req.query;

    const result = recordModel.findAll(
      { type, category, dateFrom, dateTo },
      { page: parseInt(page, 10), limit: Math.min(parseInt(limit, 10), 100) }
    );

    return res.json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
}

// GET /api/records/:id
function getRecord(req, res, next) {
  try {
    const record = recordModel.findById(req.params.id);
    if (!record) {
      return res.status(404).json({ success: false, error: 'Record not found.' });
    }
    return res.json({ success: true, data: record });
  } catch (err) {
    next(err);
  }
}

// POST /api/records
function createRecord(req, res, next) {
  try {
    const { amount, type, category, date, notes } = req.body;

    const record = recordModel.create({
      amount: parseFloat(amount),
      type,
      category: category.trim(),
      date,
      notes,
      created_by: req.user.id,
    });

    return res.status(201).json({ success: true, data: record });
  } catch (err) {
    next(err);
  }
}

// PATCH /api/records/:id
function updateRecord(req, res, next) {
  try {
    const record = recordModel.findById(req.params.id);
    if (!record) {
      return res.status(404).json({ success: false, error: 'Record not found.' });
    }

    const updated = recordModel.update(req.params.id, req.body);
    return res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/records/:id  (soft delete)
function deleteRecord(req, res, next) {
  try {
    const record = recordModel.findById(req.params.id);
    if (!record) {
      return res.status(404).json({ success: false, error: 'Record not found.' });
    }

    recordModel.remove(req.params.id);
    return res.json({ success: true, message: 'Record deleted.' });
  } catch (err) {
    next(err);
  }
}

module.exports = { listRecords, getRecord, createRecord, updateRecord, deleteRecord };
