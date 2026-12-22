const { AlertRule, AlertEvent } = require('../models/repository');
const alertService = require('../services/alertService');

exports.getRules = async (req, res) => {
  try {
    const rules = await AlertRule.find({}, { createdAt: -1 });
    return res.json(rules);
  } catch (err) {
    return res.status(500).json({ error: 'Failed to retrieve alert rules.' });
  }
};

exports.createRule = async (req, res) => {
  try {
    const { name, ruleType = 'trend_status', keyword = '', targetStatus = 'STRENGTHENING', minScore = 75, webhookUrl = '' } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Alert rule name is required.' });
    }
    const created = await AlertRule.create({
      name: name.trim(),
      ruleType,
      keyword: keyword.trim(),
      targetStatus: targetStatus.toUpperCase(),
      minScore: Number(minScore) || 75,
      webhookUrl: webhookUrl.trim(),
      active: true,
      createdBy: req.user?.name || 'Market Analyst',
      createdAt: new Date()
    });
    return res.status(201).json({ message: 'Alert rule created.', rule: created });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to create alert rule.' });
  }
};

exports.toggleRule = async (req, res) => {
  try {
    const rule = await AlertRule.findById(req.params.id);
    if (!rule) return res.status(404).json({ error: 'Alert rule not found.' });
    const updated = await AlertRule.findByIdAndUpdate(req.params.id, { active: !rule.active });
    return res.json({ message: `Rule ${updated.active ? 'activated' : 'paused'}.`, rule: updated });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to toggle rule.' });
  }
};

exports.deleteRule = async (req, res) => {
  try {
    await AlertRule.findByIdAndDelete(req.params.id);
    return res.json({ message: 'Alert rule deleted.' });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to delete alert rule.' });
  }
};

exports.getEvents = async (req, res) => {
  try {
    const limit = Math.min(100, parseInt(req.query.limit, 10) || 40);
    const events = await AlertEvent.find({}, { createdAt: -1 }, limit);
    const unreadCount = events.filter(e => !e.read).length;
    return res.json({ events, unreadCount });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch alert events.' });
  }
};

exports.markRead = async (req, res) => {
  try {
    const updated = await AlertEvent.findByIdAndUpdate(req.params.id, { read: true });
    if (!updated) return res.status(404).json({ error: 'Alert event not found.' });
    return res.json({ event: updated });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to mark alert read.' });
  }
};

exports.markAllRead = async (req, res) => {
  try {
    const unread = await AlertEvent.find({ read: false });
    for (const ev of unread) {
      await AlertEvent.findByIdAndUpdate(ev._id, { read: true });
    }
    return res.json({ message: 'All alerts marked as read.', updated: unread.length });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to mark alerts read.' });
  }
};

exports.testWebhook = async (req, res) => {
  try {
    const { webhookUrl } = req.body;
    const appUrl = process.env.APP_URL || `http://localhost:${process.env.PORT || 5000}`;
    const delivered = await alertService.deliverWebhook(webhookUrl, {
      severity: 'medium',
      title: 'MarketSignal AI Webhook Verification',
      message: `Live webhook test sent at ${new Date().toLocaleString()}.`,
      sourceUrl: appUrl
    });
    if (!delivered) {
      return res.status(400).json({ error: 'Webhook delivery failed or URL is invalid/blank.' });
    }
    return res.json({ message: 'Test webhook delivered successfully!' });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};
