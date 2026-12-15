const express = require('express');
const UserController = require('../controllers/userController');
const { verifyToken } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(verifyToken);

router.get('/me', UserController.getMe);
router.put('/me/bio', UserController.updateBio);
router.get('/me/audit-logs', UserController.getAuditLogs);
router.get('/directory', UserController.searchDirectory);

module.exports = router;
