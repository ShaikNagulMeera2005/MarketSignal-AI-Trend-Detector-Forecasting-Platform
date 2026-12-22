const express = require('express');
const router = express.Router();
const signalController = require('../controllers/signalController');

router.get('/', signalController.getSignals);
router.get('/export/csv', signalController.exportCsv);
router.get('/:id', signalController.getSignalById);

module.exports = router;
