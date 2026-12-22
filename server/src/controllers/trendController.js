const mongoose = require('mongoose');
const { Trend, Signal } = require('../models/repository');
const mementoService = require('../services/mementoService');

function escapeCsv(val) {
  const s = String(val ?? '').replace(/\r?\n/g, ' ');
  return /[",]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

exports.getTrends = async (req, res) => {
  try {
    const { status, category, search, sortBy = 'score', order = 'desc' } = req.query;

    const query = {};
    if (status && status !== 'ALL') {
      query.trendStatus = status.toUpperCase();
    }
    if (category && category !== 'ALL') {
      query.category = category;
    }
    if (search && search.trim()) {
      query.name = { $regex: search.trim(), $options: 'i' };
    }

    let sortOption = { trendScore: -1 };
    if (sortBy === 'signals') {
      sortOption = { signalCount: order === 'asc' ? 1 : -1 };
    } else if (sortBy === 'recent') {
      sortOption = { lastUpdatedAt: order === 'asc' ? 1 : -1 };
    } else if (sortBy === 'confidence') {
      sortOption = { confidenceScore: order === 'asc' ? 1 : -1 };
    } else {
      sortOption = { trendScore: order === 'asc' ? 1 : -1 };
    }

    const trends = await Trend.find(query, sortOption);
    return res.json(trends);
  } catch (error) {
    console.error('[TrendController.getTrends] Error:', error);
    return res.status(500).json({ error: 'Failed to retrieve trends.' });
  }
};

exports.compareTrends = async (req, res) => {
  try {
    const idsParam = String(req.query.ids || '');
    const ids = idsParam.split(',').map(s => s.trim()).filter(Boolean).slice(0, 4);

    if (ids.length === 0) {
      return res.status(400).json({ error: 'Provide 1 to 4 trend IDs via ?ids=...' });
    }

    const compared = [];
    const timelineSet = new Map();

    for (const id of ids) {
      const trend = await Trend.findById(id);
      if (!trend) continue;

      const memento = await mementoService.getTopicMemory(trend.name);
      const rawHistory = (memento?.history && memento.history.length > 0)
        ? memento.history
        : (trend.historicalObservations || []);

      const forecast = mementoService.forecastFromHistory(rawHistory, trend.trendScore, trend.signalCount);

      compared.push({
        id: trend._id,
        name: trend.name,
        category: trend.category,
        trendStatus: trend.trendStatus,
        trendScore: trend.trendScore,
        signalCount: trend.signalCount,
        confidenceScore: trend.confidenceScore,
        growthRate: trend.growthRate || memento?.velocityRate || 0,
        forecast,
        history: rawHistory
      });

      rawHistory.forEach((obs) => {
        const ts = obs.timestamp || obs.date || trend.lastUpdatedAt || Date.now();
        const label = new Date(ts).toLocaleString('en-US', {
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        });
        if (!timelineSet.has(label)) {
          timelineSet.set(label, { label, timestamp: new Date(ts).getTime() });
        }
        timelineSet.get(label)[trend.name] = obs.score ?? obs.trendScore ?? trend.trendScore;
        timelineSet.get(label)[`${trend.name} (Mentions)`] = obs.mentions ?? trend.signalCount;
      });
    }

    const chartData = Array.from(timelineSet.values())
      .sort((a, b) => a.timestamp - b.timestamp);

    return res.json({ trends: compared, chartData });
  } catch (error) {
    console.error('[TrendController.compareTrends] Error:', error);
    return res.status(500).json({ error: 'Failed to compare trends.' });
  }
};

exports.exportCsv = async (req, res) => {
  try {
    const trends = await Trend.find({}, { trendScore: -1 });
    const header = ['Name', 'Category', 'Status', 'Score', 'Confidence', 'Signals', 'GrowthRate%', 'Summary', 'LastUpdated'];
    const rows = trends.map(t => [
      escapeCsv(t.name),
      escapeCsv(t.category),
      escapeCsv(t.trendStatus),
      escapeCsv(t.trendScore),
      escapeCsv(t.confidenceScore),
      escapeCsv(t.signalCount),
      escapeCsv(t.growthRate || 0),
      escapeCsv(t.aiSummary || t.description),
      escapeCsv(t.lastUpdatedAt)
    ].join(','));

    const csv = [header.join(','), ...rows].join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="MarketSignal_Trends_${new Date().toISOString().split('T')[0]}.csv"`);
    return res.send(csv);
  } catch (error) {
    return res.status(500).json({ error: 'Failed to export trends CSV.' });
  }
};

exports.getTrendById = async (req, res) => {
  try {
    const { id } = req.params;
    const trend = await Trend.findById(id);
    if (!trend) {
      return res.status(404).json({ error: 'Trend not found.' });
    }

    const mementoRecord = await mementoService.getTopicMemory(trend.name);
    const historyForForecast = (mementoRecord?.history?.length > 0)
      ? mementoRecord.history
      : (trend.historicalObservations || []);
    const forecast = mementoService.forecastFromHistory(historyForForecast, trend.trendScore, trend.signalCount);

    const relatedSignals = await Signal.find({
      category: trend.category
    }, { detectedAt: -1 }, 10);

    return res.json({
      ...trend,
      mementoDetails: mementoRecord,
      forecast,
      relatedSignals
    });
  } catch (error) {
    console.error('[TrendController.getTrendById] Error:', error);
    return res.status(500).json({ error: 'Failed to retrieve trend details.' });
  }
};

exports.updateTrend = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;
    const updated = await Trend.findByIdAndUpdate(id, updates);
    if (!updated) {
      return res.status(404).json({ error: 'Trend not found.' });
    }
    return res.json({ message: 'Trend updated successfully.', trend: updated });
  } catch (error) {
    console.error('[TrendController.updateTrend] Error:', error);
    return res.status(500).json({ error: 'Failed to update trend.' });
  }
};

exports.addNote = async (req, res) => {
  try {
    const { id } = req.params;
    const { text, author } = req.body;
    if (!text || !text.trim()) {
      return res.status(400).json({ error: 'Note text is required.' });
    }

    const trend = await Trend.findById(id);
    if (!trend) return res.status(404).json({ error: 'Trend not found.' });

    const note = {
      _id: new mongoose.Types.ObjectId().toString(),
      author: req.user?.name || author || 'Market Analyst',
      authorEmail: req.user?.email || '',
      role: req.user?.role || 'analyst',
      text: text.trim(),
      createdAt: new Date()
    };

    const updatedNotes = [note, ...(trend.notes || [])];
    const updated = await Trend.findByIdAndUpdate(id, { notes: updatedNotes });

    return res.status(201).json({ message: 'Annotation saved.', note, notes: updated.notes });
  } catch (error) {
    console.error('[TrendController.addNote] Error:', error);
    return res.status(500).json({ error: 'Failed to save annotation.' });
  }
};

exports.deleteNote = async (req, res) => {
  try {
    const { id, noteId } = req.params;
    const trend = await Trend.findById(id);
    if (!trend) return res.status(404).json({ error: 'Trend not found.' });

    const updatedNotes = (trend.notes || []).filter(n => String(n._id) !== String(noteId));
    const updated = await Trend.findByIdAndUpdate(id, { notes: updatedNotes });
    return res.json({ message: 'Annotation deleted.', notes: updated.notes });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to delete annotation.' });
  }
};

exports.deleteTrend = async (req, res) => {
  try {
    const { id } = req.params;
    const removed = await Trend.findByIdAndDelete(id);
    if (!removed) {
      return res.status(404).json({ error: 'Trend not found.' });
    }
    return res.json({ message: 'Trend removed successfully.' });
  } catch (error) {
    console.error('[TrendController.deleteTrend] Error:', error);
    return res.status(500).json({ error: 'Failed to delete trend.' });
  }
};
