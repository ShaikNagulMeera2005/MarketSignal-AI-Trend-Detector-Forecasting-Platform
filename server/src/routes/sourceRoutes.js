const express = require('express');
const router = express.Router();
const sourceController = require('../controllers/sourceController');
const { protectInProd } = require('../middleware/auth');

router.get('/', sourceController.getSources);
router.post('/', protectInProd, sourceController.addSource);
router.patch('/:id/toggle', protectInProd, sourceController.toggleActive);
router.post('/:id/scan', protectInProd, sourceController.scanSource);
router.delete('/:id', protectInProd, sourceController.deleteSource);

module.exports = router;
