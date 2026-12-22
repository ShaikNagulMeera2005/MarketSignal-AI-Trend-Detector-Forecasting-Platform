const express = require('express');
const router = express.Router();
const reportController = require('../controllers/reportController');
const { protectInProd } = require('../middleware/auth');

router.get('/insights', reportController.getMarketInsights);
router.post('/generate', protectInProd, reportController.generateReport);
router.get('/', reportController.getReports);
router.get('/:id/export', reportController.exportReport);
router.get('/:id', reportController.getReportById);
router.delete('/:id', protectInProd, reportController.deleteReport);

module.exports = router;
