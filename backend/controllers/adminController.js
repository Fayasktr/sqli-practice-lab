const UserModel = require('../models/userModel');

const AdminController = {
  async listUsers(req, res) {
    const search = req.query.search || '';
    const sortBy = req.query.sortBy || 'id';
    const order = req.query.order || 'ASC';

    try {
      const { users, executedQuery } = await UserModel.findAllAdmin({ search, sortBy, order });
      res.json({ users, executedQuery });
    } catch (err) {
      res.status(500).json({ error: 'Failed to fetch users', dbError: err.message });
    }
  },

  async editUser(req, res) {
    const { id } = req.params;
    const { name, email, role } = req.body;
    if (!name || !email || !role) {
      return res.status(400).json({ error: 'Name, email, and role are required.' });
    }

    try {
      const user = await UserModel.updateUserAdmin(id, { name, email, role });
      if (!user) return res.status(404).json({ error: 'User not found.' });
      res.json({ user });
    } catch (err) {
      res.status(500).json({ error: 'Failed to update user', dbError: err.message });
    }
  },

  async blockUser(req, res) {
    const { id } = req.params;
    const { is_blocked } = req.body;

    try {
      const user = await UserModel.toggleBlockStatus(id, is_blocked);
      if (!user) return res.status(404).json({ error: 'User not found.' });
      res.json({ user });
    } catch (err) {
      res.status(500).json({ error: 'Failed to update block status', dbError: err.message });
    }
  },
};

module.exports = AdminController;
