const express = require('express');
const router = express.Router();
const schedulerController = require('../controllers/schedulerController');
const { protectInProd } = require('../middleware/auth');

router.get('/status', schedulerController.getStatus);
router.put('/config', protectInProd, schedulerController.updateConfig);
router.post('/run-now', protectInProd, schedulerController.runNow);

module.exports = router;
