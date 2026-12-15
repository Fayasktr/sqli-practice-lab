const express = require('express');
const AuthController = require('../controllers/authController');

const router = express.Router();

router.post('/signup', AuthController.signup);
router.post('/login', AuthController.login);
router.get('/check-email', AuthController.checkEmail);
router.post('/forgot-password', AuthController.forgotPassword);

module.exports = router;
