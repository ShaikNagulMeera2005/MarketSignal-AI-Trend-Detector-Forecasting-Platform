const express = require('express');
const router = express.Router();
const systemController = require('../controllers/systemController');
const { authenticate, requireRole } = require('../middleware/auth');

router.get('/status', systemController.getSystemStatus);
router.post('/keys', authenticate, requireRole('lead_analyst', 'admin'), systemController.updateKeys);
router.post('/live-sync', authenticate, requireRole('lead_analyst', 'admin'), systemController.liveSync);
router.post('/reset-seed', authenticate, requireRole('lead_analyst', 'admin'), systemController.resetSeedData);

module.exports = router;
