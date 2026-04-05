// src/controllers/authController.js
const userModel = require('../models/userModel');
const { generateToken } = require('../middleware/auth');

// POST /api/auth/register
async function register(req, res, next) {
  try {
    const { name, email, password, role } = req.body;

    if (await userModel.findByEmail(email)) {
      return res.status(409).json({ success: false, error: 'Email already in use.' });
    }

    const user = await userModel.create({ name, email, password, role });
    const token = generateToken(user);

    return res.status(201).json({ success: true, data: { user, token } });
  } catch (err) {
    next(err);
  }
}

// POST /api/auth/login
async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    const userWithPw = userModel.findByEmail(email);
    if (!userWithPw) {
      return res.status(401).json({ success: false, error: 'Invalid credentials.' });
    }

    if (userWithPw.status === 'inactive') {
      return res.status(403).json({ success: false, error: 'Account is inactive.' });
    }

    const valid = await userModel.verifyPassword(password, userWithPw.password);
    if (!valid) {
      return res.status(401).json({ success: false, error: 'Invalid credentials.' });
    }

    const { password: _pw, ...user } = userWithPw;
    const token = generateToken(user);

    return res.json({ success: true, data: { user, token } });
  } catch (err) {
    next(err);
  }
}

// GET /api/auth/me
function me(req, res) {
  return res.json({ success: true, data: req.user });
}

module.exports = { register, login, me };
