const express = require('express');
const router = express.Router();
const trendController = require('../controllers/trendController');
const { protectInProd } = require('../middleware/auth');

router.get('/', trendController.getTrends);
router.get('/compare', trendController.compareTrends);
router.get('/export/csv', trendController.exportCsv);
router.get('/:id', trendController.getTrendById);
router.put('/:id', protectInProd, trendController.updateTrend);
router.post('/:id/notes', protectInProd, trendController.addNote);
router.delete('/:id/notes/:noteId', protectInProd, trendController.deleteNote);
router.delete('/:id', protectInProd, trendController.deleteTrend);

module.exports = router;
