const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { authenticate, requireRole } = require('../middleware/auth');

router.get('/config', authController.getAuthConfig);
router.post('/register', authController.register);
router.post('/login', authController.login);
router.post('/guest-login', authController.guestLogin);
router.get('/me', authenticate, authController.me);
router.get('/users', authenticate, requireRole('lead_analyst', 'admin'), authController.listUsers);
router.patch('/users/:id/role', authenticate, requireRole('lead_analyst', 'admin'), authController.updateUserRole);

module.exports = router;
