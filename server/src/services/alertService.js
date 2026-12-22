const axios = require('axios');
const { AlertRule, AlertEvent } = require('../models/repository');

class AlertService {
  async deliverWebhook(webhookUrl, event) {
    const targetUrl = (webhookUrl || process.env.DEFAULT_WEBHOOK_URL || '').trim();
    if (!targetUrl || !targetUrl.startsWith('http')) return false;

    try {
      const payload = {
        text: `🚨 *[MarketSignal AI - ${String(event.severity || 'medium').toUpperCase()}]* ${event.title}\n${event.message}${event.sourceUrl ? `\nSource: ${event.sourceUrl}` : ''}`,
        content: `**MarketSignal AI Alert (${event.severity?.toUpperCase() || 'INFO'})**: **${event.title}** — ${event.message}`,
        event
      };
      await axios.post(targetUrl, payload, { timeout: 6000 });
      return true;
    } catch (err) {
      console.warn(`[AlertService] Webhook delivery failed (${targetUrl}):`, err.message);
      return false;
    }
  }

  async _createEventIfNotDuplicate({ rule, severity, title, message, entityType, entityId, sourceUrl }) {
    const recent = await AlertEvent.find({
      ruleId: rule?._id ? String(rule._id) : 'system',
      entityId: entityId ? String(entityId) : title
    }, { createdAt: -1 }, 1);

    if (recent.length > 0) {
      const ageMs = Date.now() - new Date(recent[0].createdAt).getTime();
      if (ageMs < 30 * 60 * 1000) {
        return null;
      }
    }

    const eventDoc = {
      ruleId: rule?._id ? String(rule._id) : 'system',
      ruleName: rule?.name || 'Automated Market Monitor',
      severity: severity || 'medium',
      title,
      message,
      entityType: entityType || 'trend',
      entityId: entityId ? String(entityId) : '',
      sourceUrl: sourceUrl || '',
      read: false,
      webhookDelivered: false,
      createdAt: new Date()
    };

    const delivered = await this.deliverWebhook(rule?.webhookUrl, eventDoc);
    eventDoc.webhookDelivered = delivered;

    const saved = await AlertEvent.create(eventDoc);
    if (rule?._id) {
      await AlertRule.findByIdAndUpdate(rule._id, { lastTriggeredAt: new Date() });
    }
    return saved;
  }

  async evaluateTrendsAndSignals(trends = [], signals = []) {
    const rules = await AlertRule.find({ active: true });
    if (!rules || rules.length === 0) return [];

    const triggered = [];

    for (const rule of rules) {
      const kw = (rule.keyword || '').trim().toLowerCase();

      if (rule.ruleType === 'trend_status' || rule.ruleType === 'score_threshold') {
        for (const trend of trends) {
          const nameMatch = !kw || `${trend.name} ${trend.description || ''} ${trend.category || ''}`.toLowerCase().includes(kw);
          if (!nameMatch) continue;

          if (rule.ruleType === 'trend_status' && rule.targetStatus && trend.trendStatus === rule.targetStatus.toUpperCase()) {
            const ev = await this._createEventIfNotDuplicate({
              rule,
              severity: trend.trendStatus === 'STRENGTHENING' || trend.trendStatus === 'NEW' ? 'high' : 'medium',
              title: `${trend.name} is now ${trend.trendStatus}`,
              message: `Trend score ${trend.trendScore}/100 with ${trend.signalCount || 1} live signal(s). ${trend.historicalComparison || ''}`.trim(),
              entityType: 'trend',
              entityId: trend._id || trend.name,
              sourceUrl: trend.supportingEvidence?.[0]?.sourceUrl || ''
            });
            if (ev) triggered.push(ev);
          }

          if (rule.ruleType === 'score_threshold' && Number(trend.trendScore || 0) >= Number(rule.minScore || 75)) {
            const ev = await this._createEventIfNotDuplicate({
              rule,
              severity: Number(trend.trendScore) >= 85 ? 'high' : 'medium',
              title: `Score Threshold Crossed: ${trend.name} (${trend.trendScore}/100)`,
              message: `Matched rule "${rule.name}" (threshold >= ${rule.minScore}). Status: ${trend.trendStatus}.`,
              entityType: 'trend',
              entityId: trend._id || trend.name,
              sourceUrl: trend.supportingEvidence?.[0]?.sourceUrl || ''
            });
            if (ev) triggered.push(ev);
          }
        }
      }

      if (rule.ruleType === 'keyword_spike' && kw) {
        const matchedSignals = signals.filter(s =>
          `${s.title} ${s.content} ${(s.keywords || []).join(' ')}`.toLowerCase().includes(kw)
        );
        if (matchedSignals.length > 0) {
          const ev = await this._createEventIfNotDuplicate({
            rule,
            severity: matchedSignals.length >= 3 ? 'high' : 'medium',
            title: `Keyword Spike Detected: "${rule.keyword}" (${matchedSignals.length} signals)`,
            message: `Latest match: "${matchedSignals[0].title}" from ${matchedSignals[0].sourceName || matchedSignals[0].sourceUrl}.`,
            entityType: 'signal',
            entityId: `${rule._id}-${matchedSignals[0].title.slice(0, 30)}`,
            sourceUrl: matchedSignals[0].sourceUrl
          });
          if (ev) triggered.push(ev);
        }
      }
    }

    return triggered;
  }

  async evaluateCompetitorUpdate(competitor, newActivities = []) {
    if (!competitor || newActivities.length === 0) return [];
    const rules = await AlertRule.find({ active: true, ruleType: 'competitor_activity' });
    const triggered = [];

    for (const rule of rules) {
      const kw = (rule.keyword || '').trim().toLowerCase();
      if (kw && !competitor.name.toLowerCase().includes(kw)) continue;

      const highImpact = newActivities.find(a => a.impactLevel === 'high') || newActivities[0];
      if (highImpact) {
        const ev = await this._createEventIfNotDuplicate({
          rule,
          severity: highImpact.impactLevel === 'high' ? 'high' : 'medium',
          title: `Competitor Update: ${competitor.name} — ${highImpact.title}`,
          message: highImpact.description || competitor.lastActivitySummary || 'New competitor activity detected.',
          entityType: 'competitor',
          entityId: competitor._id || competitor.name,
          sourceUrl: highImpact.sourceUrl || competitor.websiteUrl
        });
        if (ev) triggered.push(ev);
      }
    }

    return triggered;
  }
}

module.exports = new AlertService();
