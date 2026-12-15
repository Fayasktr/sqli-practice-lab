const UserModel = require('../models/userModel');

const UserController = {
  async getMe(req, res) {
    try {
      const user = await UserModel.findById(req.user.id);
      if (!user) return res.status(404).json({ error: 'User not found' });
      res.json({ user });
    } catch (err) {
      res.status(500).json({ error: 'Failed to load profile', dbError: err.message });
    }
  },

  async searchDirectory(req, res) {
    const q = req.query.q || '';
    try {
      const { members, executedQuery } = await UserModel.searchDirectory(q);
      res.json({ members, executedQuery });
    } catch (err) {
      res.status(500).json({ error: 'Directory search failed', dbError: err.message });
    }
  },

  // Step 1 of Second-Order SQLi: Safely updates bio/tag
  async updateBio(req, res) {
    const { bio } = req.body;
    if (typeof bio !== 'string' || !bio.trim()) {
      return res.status(400).json({ error: 'Bio tag is required.' });
    }
    try {
      const user = await UserModel.updateBioSafe(req.user.id, bio);
      res.json({ user, message: 'Bio tag saved safely using a Parameterized Query.' });
    } catch (err) {
      res.status(500).json({ error: 'Failed to update bio', dbError: err.message });
    }
  },

  // Step 2 of Second-Order SQLi: Uses stored bio unsafely!
  async getAuditLogs(req, res) {
    try {
      const user = await UserModel.findById(req.user.id);
      if (!user) return res.status(404).json({ error: 'User not found' });

      const { logs, executedQuery } = await UserModel.getAuditLogsByTag(user.bio);
      res.json({ logs, executedQuery, usedTag: user.bio });
    } catch (err) {
      res.status(500).json({ error: 'Failed to load audit logs', dbError: err.message });
    }
  },
};

module.exports = UserController;
