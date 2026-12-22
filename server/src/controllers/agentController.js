const agentService = require('../services/agentService');

exports.listSessions = async (req, res) => {
  try {
    const sessions = await agentService.listSessions(25);
    return res.json(sessions);
  } catch (err) {
    console.error('[AgentController.listSessions] Error:', err);
    return res.status(500).json({ error: 'Failed to load agent sessions.' });
  }
};

exports.getSession = async (req, res) => {
  try {
    const session = await agentService.getSession(req.params.id);
    if (!session) return res.status(404).json({ error: 'Agent session not found.' });
    return res.json(session);
  } catch (err) {
    console.error('[AgentController.getSession] Error:', err);
    return res.status(500).json({ error: 'Failed to load agent session.' });
  }
};

exports.runAutonomous = async (req, res) => {
  try {
    const { goal, sessionId } = req.body;
    if (!goal || !goal.trim()) {
      return res.status(400).json({ error: 'Goal prompt is required.' });
    }
    const session = await agentService.startAutonomousRun({
      goal,
      sessionId,
      userName: req.user?.name || 'Market Analyst'
    });
    return res.status(202).json({
      message: 'Autonomous AI Agent started.',
      sessionId: session._id,
      session
    });
  } catch (err) {
    console.error('[AgentController.runAutonomous] Error:', err);
    return res.status(500).json({ error: err.message || 'Failed to launch autonomous agent.' });
  }
};

exports.sendChatMessage = async (req, res) => {
  try {
    const { message, sessionId } = req.body;
    if (!message || !message.trim()) {
      return res.status(400).json({ error: 'Chat message is required.' });
    }
    const session = await agentService.sendChatMessage({
      message,
      sessionId,
      userName: req.user?.name || 'Market Analyst'
    });
    return res.status(202).json({
      message: 'Agent is processing your request.',
      sessionId: session._id,
      session
    });
  } catch (err) {
    console.error('[AgentController.sendChatMessage] Error:', err);
    return res.status(500).json({ error: err.message || 'Failed to process agent message.' });
  }
};

exports.streamSession = async (req, res) => {
  const sessionId = String(req.params.sessionId);

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  const current = await agentService.getSession(sessionId);
  if (current) {
    res.write(`data: ${JSON.stringify({ type: 'init', session: current })}\n\n`);
    if (current.status === 'completed' || current.status === 'failed') {
      res.write(`data: ${JSON.stringify({ type: current.status === 'completed' ? 'done' : 'error', session: current })}\n\n`);
      return res.end();
    }
  }

  const emitter = agentService.getEmitter();
  const listener = (payload) => {
    res.write(`data: ${JSON.stringify(payload)}\n\n`);
    if (payload.type === 'done' || payload.type === 'error') {
      emitter.off(sessionId, listener);
      res.end();
    }
  };

  emitter.on(sessionId, listener);

  const heartbeat = setInterval(() => {
    res.write(': ping\n\n');
  }, 15000);

  req.on('close', () => {
    clearInterval(heartbeat);
    emitter.off(sessionId, listener);
  });
};

exports.deleteSession = async (req, res) => {
  try {
    await agentService.deleteSession(req.params.id);
    return res.json({ message: 'Agent session deleted.' });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to delete session.' });
  }
};
