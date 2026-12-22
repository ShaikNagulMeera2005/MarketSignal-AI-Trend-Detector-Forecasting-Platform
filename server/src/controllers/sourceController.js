const { Source, Signal, Trend } = require('../models/repository');
const firecrawlService = require('../services/firecrawlService');
const llmService = require('../services/llmService');
const mementoService = require('../services/mementoService');
const alertService = require('../services/alertService');

exports.getSources = async (req, res) => {
  try {
    const sources = await Source.find({}, { createdAt: -1 });
    return res.json(sources);
  } catch (error) {
    console.error('[SourceController.getSources] Error:', error);
    return res.status(500).json({ error: 'Failed to retrieve sources.' });
  }
};

exports.addSource = async (req, res) => {
  try {
    const { url, name, sourceType = 'publication', category = 'Technology', notes = '' } = req.body;
    if (!url || !url.startsWith('http')) {
      return res.status(400).json({ error: 'A valid HTTP/HTTPS URL is required.' });
    }

    const domain = url.replace(/https?:\/\//i, '').split('/')[0];
    const sourceName = name && name.trim() ? name.trim() : domain;

    const existing = await Source.findOne({ url: url.trim() });
    if (existing) {
      return res.status(400).json({ error: 'This source URL is already being monitored.' });
    }

    const created = await Source.create({
      url: url.trim(),
      name: sourceName,
      sourceType,
      category,
      active: true,
      lastScannedAt: null,
      signalCount: 0,
      notes,
      createdAt: new Date()
    });

    return res.status(201).json({
      message: 'Source added to monitoring registry.',
      source: created
    });
  } catch (error) {
    console.error('[SourceController.addSource] Error:', error);
    return res.status(500).json({ error: 'Failed to add source.' });
  }
};

exports.toggleActive = async (req, res) => {
  try {
    const { id } = req.params;
    const source = await Source.findById(id);
    if (!source) {
      return res.status(404).json({ error: 'Source not found.' });
    }

    const updated = await Source.findByIdAndUpdate(id, {
      active: !source.active
    });

    return res.json({
      message: `Source monitoring ${updated.active ? 'enabled' : 'disabled'}.`,
      source: updated
    });
  } catch (error) {
    console.error('[SourceController.toggleActive] Error:', error);
    return res.status(500).json({ error: 'Failed to toggle source status.' });
  }
};

exports.deleteSource = async (req, res) => {
  try {
    const { id } = req.params;
    await Source.findByIdAndDelete(id);
    return res.json({ message: 'Source deleted from registry.' });
  } catch (error) {
    console.error('[SourceController.deleteSource] Error:', error);
    return res.status(500).json({ error: 'Failed to delete source.' });
  }
};

exports.scanSource = async (req, res) => {
  try {
    const { id } = req.params;
    const source = await Source.findById(id);
    if (!source) {
      return res.status(404).json({ error: 'Source not found.' });
    }

    const crawlResult = await firecrawlService.scrapeUrl(source.url, { keyword: source.category });
    if (!crawlResult.success) {
      return res.status(502).json({ error: `Live fetch failed for ${source.name}: ${crawlResult.error || 'No readable content'}` });
    }

    const extraction = await llmService.extractSignalsAndTopics([crawlResult], source.name);
    const savedSignals = [];
    for (const sig of (extraction.signals || []).slice(0, 20)) {
      const existingSig = await Signal.findOne({ sourceUrl: sig.sourceUrl, title: sig.title });
      if (!existingSig) {
        const created = await Signal.create({
          ...sig,
          publishedAt: sig.publishedAt ? new Date(sig.publishedAt) : new Date(),
          detectedAt: new Date()
        });
        savedSignals.push(created);
      }
    }

    const savedTrends = [];
    for (const topic of (extraction.candidateTopics || []).slice(0, 4)) {
      const evalResult = await mementoService.compareAndEvaluate(topic.name, {
        mentions: topic.estimatedMentions || 2,
        trendScore: 68,
        sourceUrls: topic.sourceUrls || [source.url],
        summary: topic.description,
        category: topic.category
      });
      const related = savedSignals.length > 0 ? savedSignals : (extraction.signals || []).slice(0, 5);
      const fullTrend = await llmService.synthesizeTrendAnalysis(topic, evalResult, related);
      const existingTrend = await Trend.findOne({ name: fullTrend.name });
      const obs = {
        date: new Date(),
        mentions: fullTrend.signalCount || 1,
        score: fullTrend.trendScore || 68,
        status: fullTrend.trendStatus,
        sourceCount: 1,
        summary: fullTrend.aiSummary
      };
      if (existingTrend) {
        const upd = await Trend.findByIdAndUpdate(existingTrend._id, {
          ...fullTrend,
          historicalObservations: [...(existingTrend.historicalObservations || []), obs].slice(-40),
          notes: existingTrend.notes || [],
          lastUpdatedAt: new Date()
        });
        savedTrends.push(upd);
      } else {
        const created = await Trend.create({
          ...fullTrend,
          historicalObservations: [obs],
          notes: [],
          lastUpdatedAt: new Date()
        });
        savedTrends.push(created);
      }
    }

    await alertService.evaluateTrendsAndSignals(savedTrends, savedSignals);

    const updated = await Source.findByIdAndUpdate(id, {
      lastScannedAt: new Date(),
      signalCount: (source.signalCount || 0) + Math.max(1, savedSignals.length)
    });

    return res.json({
      message: `Live scan of ${source.name} extracted ${savedSignals.length} new signal(s) & updated ${savedTrends.length} trend(s).`,
      source: updated,
      signalsExtracted: savedSignals.length,
      trendsUpdated: savedTrends.length,
      crawlResult
    });
  } catch (error) {
    console.error('[SourceController.scanSource] Error:', error);
    return res.status(500).json({ error: 'Failed to scan source.' });
  }
};
