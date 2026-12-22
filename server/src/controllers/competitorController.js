const { Competitor } = require('../models/repository');
const firecrawlService = require('../services/firecrawlService');
const llmService = require('../services/llmService');
const alertService = require('../services/alertService');

exports.getCompetitors = async (req, res) => {
  try {
    const competitors = await Competitor.find({}, { lastScannedAt: -1 });
    return res.json(competitors);
  } catch (error) {
    console.error('[CompetitorController.getCompetitors] Error:', error);
    return res.status(500).json({ error: 'Failed to retrieve competitors list.' });
  }
};

exports.addCompetitor = async (req, res) => {
  try {
    const { name, websiteUrl, productPages = [], industry = 'Technology' } = req.body;
    if (!name || !websiteUrl) {
      return res.status(400).json({ error: 'Competitor name and website URL are required.' });
    }

    const created = await Competitor.create({
      name: name.trim(),
      websiteUrl: websiteUrl.trim(),
      productPages: Array.isArray(productPages) ? productPages : [productPages].filter(Boolean),
      industry,
      trackingStatus: 'active',
      lastActivitySummary: `Initialized real-time monitoring for ${name}. Baseline scan pending.`,
      lastContentSnapshot: '',
      lastDiffSummary: 'Baseline snapshot pending',
      pageSnapshots: [],
      recentActivities: [],
      lastScannedAt: null
    });

    return res.status(201).json({
      message: 'Competitor added to real-time intelligence tracking.',
      competitor: created
    });
  } catch (error) {
    console.error('[CompetitorController.addCompetitor] Error:', error);
    return res.status(500).json({ error: 'Failed to add competitor.' });
  }
};

exports.scanCompetitor = async (req, res) => {
  try {
    const { id } = req.params;
    const competitor = await Competitor.findById(id);
    if (!competitor) {
      return res.status(404).json({ error: 'Competitor not found.' });
    }

    const allPages = [competitor.websiteUrl, ...(competitor.productPages || [])]
      .map(u => String(u || '').trim())
      .filter(u => u.startsWith('http'));

    console.log(`[CompetitorController] Real-time scan for ${competitor.name} across ${allPages.length} URL(s) + live news...`);

    const [scrapes, newsRes] = await Promise.all([
      firecrawlService.crawlUrls(allPages.slice(0, 5), { keyword: competitor.name }),
      firecrawlService.searchGoogleNews(competitor.name, 8)
    ]);

    const successfulScrapes = scrapes.filter(s => s && s.success);
    const primaryScrape = successfulScrapes[0] || {
      url: competitor.websiteUrl,
      content: '',
      articles: newsRes.articles || []
    };

    const combinedText = successfulScrapes.map(s => `[${s.url}]\n${s.content || ''}`).join('\n\n');
    const diffResult = llmService.computePageDiff(competitor.lastContentSnapshot || '', combinedText);

    const analysis = await llmService.analyzeCompetitorChanges(
      competitor.name,
      primaryScrape,
      competitor.lastActivitySummary,
      diffResult,
      newsRes.articles || []
    );

    const existingActivities = competitor.recentActivities || [];
    const newActivities = (analysis.activities || [])
      .filter(a => !existingActivities.some(ex => ex.title === a.title))
      .map(a => ({ ...a, detectedAt: new Date() }));

    const pageSnapshots = successfulScrapes.map(s => ({
      url: s.url,
      contentHash: s.contentHash || '',
      textPreview: (s.content || '').slice(0, 350),
      updatedAt: new Date()
    }));

    const diffSummary = diffResult.hasPreviousSnapshot
      ? `+${diffResult.addedCount} line(s) added, -${diffResult.removedCount} removed`
      : `Baseline snapshot captured across ${successfulScrapes.length} page(s)`;

    const updated = await Competitor.findByIdAndUpdate(id, {
      lastActivitySummary: analysis.summary || competitor.lastActivitySummary,
      lastContentSnapshot: combinedText.slice(0, 15000),
      lastContentHash: primaryScrape.contentHash || '',
      lastDiffSummary: diffSummary,
      pageSnapshots,
      recentActivities: [...newActivities, ...existingActivities].slice(0, 25),
      lastScannedAt: new Date()
    });

    await alertService.evaluateCompetitorUpdate(updated, newActivities);

    return res.json({
      message: `Live scan completed for ${competitor.name}`,
      competitor: updated,
      newActivitiesDetected: newActivities.length,
      diffResult,
      analysis
    });
  } catch (error) {
    console.error('[CompetitorController.scanCompetitor] Error:', error);
    return res.status(500).json({ error: 'Failed to scan competitor intelligence.' });
  }
};

exports.deleteCompetitor = async (req, res) => {
  try {
    const { id } = req.params;
    await Competitor.findByIdAndDelete(id);
    return res.json({ message: 'Competitor removed from monitoring.' });
  } catch (error) {
    console.error('[CompetitorController.deleteCompetitor] Error:', error);
    return res.status(500).json({ error: 'Failed to delete competitor.' });
  }
};
