const express = require('express');
const router = express.Router();
const competitorController = require('../controllers/competitorController');
const { protectInProd } = require('../middleware/auth');

router.get('/', competitorController.getCompetitors);
router.post('/', protectInProd, competitorController.addCompetitor);
router.post('/:id/scan', protectInProd, competitorController.scanCompetitor);
router.delete('/:id', protectInProd, competitorController.deleteCompetitor);

module.exports = router;
