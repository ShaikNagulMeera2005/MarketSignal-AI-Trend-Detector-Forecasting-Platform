const { Signal } = require('../models/repository');

function escapeCsv(val) {
  const s = String(val ?? '').replace(/\r?\n/g, ' ');
  return /[",]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function buildSignalQuery({ category, sentiment, entity, source, search, startDate, endDate }) {
  const query = {};

  if (category && category !== 'ALL') {
    query.category = category;
  }
  if (sentiment && sentiment !== 'ALL') {
    query.sentiment = sentiment.toLowerCase();
  }
  if (source && source !== 'ALL') {
    query.sourceName = { $regex: source.trim(), $options: 'i' };
  }
  if (entity && entity.trim()) {
    query.entities = { $regex: entity.trim(), $options: 'i' };
  }
  if (search && search.trim()) {
    const rx = { $regex: search.trim(), $options: 'i' };
    query.$or = [
      { title: rx },
      { content: rx },
      { sourceName: rx },
      { keywords: rx },
      { entities: rx }
    ];
  }
  if (startDate || endDate) {
    query.detectedAt = {};
    if (startDate) query.detectedAt.$gte = new Date(startDate);
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      query.detectedAt.$lte = end;
    }
  }
  return query;
}

exports.getSignals = async (req, res) => {
  try {
    const limit = Math.min(500, parseInt(req.query.limit, 10) || 100);
    const query = buildSignalQuery(req.query || {});
    const signals = await Signal.find(query, { detectedAt: -1 }, limit);
    return res.json(signals);
  } catch (error) {
    console.error('[SignalController.getSignals] Error:', error);
    return res.status(500).json({ error: 'Failed to retrieve signals.' });
  }
};

exports.exportCsv = async (req, res) => {
  try {
    const query = buildSignalQuery(req.query || {});
    const signals = await Signal.find(query, { detectedAt: -1 }, 500);
    const header = ['Title', 'Source', 'Category', 'Sentiment', 'Confidence', 'Keywords', 'Entities', 'PublishedAt', 'DetectedAt', 'SourceURL', 'Summary'];
    const rows = signals.map(s => [
      escapeCsv(s.title),
      escapeCsv(s.sourceName || s.sourceUrl),
      escapeCsv(s.category),
      escapeCsv(s.sentiment),
      escapeCsv(s.confidence),
      escapeCsv((s.keywords || []).join('; ')),
      escapeCsv((s.entities || []).join('; ')),
      escapeCsv(s.publishedAt || s.detectedAt),
      escapeCsv(s.detectedAt),
      escapeCsv(s.sourceUrl),
      escapeCsv(s.content)
    ].join(','));

    const csv = [header.join(','), ...rows].join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="MarketSignal_Signals_${new Date().toISOString().split('T')[0]}.csv"`);
    return res.send(csv);
  } catch (error) {
    console.error('[SignalController.exportCsv] Error:', error);
    return res.status(500).json({ error: 'Failed to export signals CSV.' });
  }
};

exports.getSignalById = async (req, res) => {
  try {
    const { id } = req.params;
    const signal = await Signal.findById(id);
    if (!signal) {
      return res.status(404).json({ error: 'Signal not found.' });
    }
    return res.json(signal);
  } catch (error) {
    console.error('[SignalController.getSignalById] Error:', error);
    return res.status(500).json({ error: 'Failed to retrieve signal.' });
  }
};
