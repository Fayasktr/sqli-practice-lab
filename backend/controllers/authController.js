const jwt = require('jsonwebtoken');
const UserModel = require('../models/userModel');
const { JWT_SECRET } = require('../middleware/authMiddleware');

const AuthController = {
  async signup(req, res) {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required.' });
    }

    try {
      const { user } = await UserModel.createUser({ name, email, password });
      const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '2h' });
      res.status(201).json({ user, token });
    } catch (err) {
      res.status(500).json({ error: 'Signup failed', dbError: err.message });
    }
  },

  async login(req, res) {
    const { email, password } = req.body;
    if (!email) {
      return res.status(400).json({ error: 'Email is required.' });
    }

    try {
      const { user, executedQuery } = await UserModel.findForLogin(email, password);
      if (!user) {
        return res.status(401).json({ error: 'Invalid email or password.' });
      }
      if (user.is_blocked) {
        return res.status(403).json({ error: 'Your account has been blocked by an administrator.' });
      }

      const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '2h' });
      res.json({ user, token, executedQuery });
    } catch (err) {
      res.status(500).json({ error: 'Database error during login', dbError: err.message });
    }
  },

  // Boolean-Based Blind SQLi Endpoint (No data or DB errors leaked!)
  async checkEmail(req, res) {
    const email = req.query.email || '';
    try {
      const exists = await UserModel.checkEmailExists(email);
      res.json({ exists });
    } catch (err) {
      // Intentionally swallow DB error to simulate true Boolean-Based Blind SQLi
      res.json({ exists: false });
    }
  },

  // Time-Based Blind SQLi Endpoint (Always returns identical response)
  async forgotPassword(req, res) {
    const { email } = req.body;
    try {
      await UserModel.lookupForPasswordReset(email || '');
    } catch (err) {
      // Intentionally swallow error to simulate true Time-Based Blind SQLi
    }
    res.json({ message: 'If that email exists in our system, a reset link has been sent.' });
  },
};

module.exports = AuthController;
