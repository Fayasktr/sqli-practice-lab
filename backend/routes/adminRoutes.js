const express = require('express');
const AdminController = require('../controllers/adminController');
const { verifyToken, requireAdmin } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(verifyToken, requireAdmin);

router.get('/users', AdminController.listUsers);
router.put('/users/:id', AdminController.editUser);
router.patch('/users/:id/block', AdminController.blockUser);

module.exports = router;
