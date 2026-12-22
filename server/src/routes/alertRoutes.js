const express = require('express');
const router = express.Router();
const alertController = require('../controllers/alertController');
const { protectInProd } = require('../middleware/auth');

router.get('/rules', alertController.getRules);
router.post('/rules', protectInProd, alertController.createRule);
router.patch('/rules/:id/toggle', protectInProd, alertController.toggleRule);
router.delete('/rules/:id', protectInProd, alertController.deleteRule);

router.get('/events', alertController.getEvents);
router.patch('/events/:id/read', protectInProd, alertController.markRead);
router.post('/events/read-all', protectInProd, alertController.markAllRead);
router.post('/test-webhook', protectInProd, alertController.testWebhook);

module.exports = router;
