const express = require('express');
const router = express.Router();
const agentController = require('../controllers/agentController');
const { protectInProd } = require('../middleware/auth');

router.get('/sessions', agentController.listSessions);
router.get('/sessions/:id', agentController.getSession);
router.post('/autonomous', protectInProd, agentController.runAutonomous);
router.post('/chat', protectInProd, agentController.sendChatMessage);
router.get('/stream/:sessionId', agentController.streamSession);
router.delete('/sessions/:id', protectInProd, agentController.deleteSession);

module.exports = router;
