const express = require('express');
const router = express.Router();
const discoveryController = require('../controllers/discoveryController');
const { protectInProd } = require('../middleware/auth');

router.post('/start-scan', protectInProd, discoveryController.startScan);
router.post('/quick-scan', protectInProd, discoveryController.quickScan);
router.get('/history', discoveryController.getScanHistory);
router.get('/stream/:scanId', discoveryController.streamScan);
router.get('/status/:scanId', discoveryController.getScanStatus);

module.exports = router;
