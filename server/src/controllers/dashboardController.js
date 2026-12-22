const { Trend, Signal, Source, AlertEvent } = require('../models/repository');
const schedulerService = require('../services/schedulerService');

exports.getStats = async (req, res) => {
  try {
    const totalSignals = await Signal.countDocuments();
    const allTrends = await Trend.find();
    const totalSources = await Source.countDocuments({ active: true });
    const allSources = await Source.find();
    const unreadAlerts = await AlertEvent.countDocuments({ read: false });
    const scheduler = await schedulerService.getStatus();

    const emergingTrends = allTrends.filter(t => t.trendStatus === 'NEW').length;
    const strengtheningTrends = allTrends.filter(t => t.trendStatus === 'STRENGTHENING').length;
    const decliningTrends = allTrends.filter(t => t.trendStatus === 'DECLINING' || t.trendStatus === 'FADING').length;
    const stableTrends = allTrends.filter(t => t.trendStatus === 'STABLE').length;

    let lastAnalysisDate = null;
    const latestSignal = (await Signal.find({}, { detectedAt: -1 }, 1))[0];
    const latestTrend = (await Trend.find({}, { lastUpdatedAt: -1 }, 1))[0];

    if (latestSignal?.detectedAt) lastAnalysisDate = latestSignal.detectedAt;
    if (latestTrend?.lastUpdatedAt) {
      if (!lastAnalysisDate || new Date(latestTrend.lastUpdatedAt) > new Date(lastAnalysisDate)) {
        lastAnalysisDate = latestTrend.lastUpdatedAt;
      }
    }

    return res.json({
      totalSignals,
      emergingTrends,
      strengtheningTrends,
      decliningTrends,
      stableTrends,
      totalTrends: allTrends.length,
      sourcesMonitored: totalSources || allSources.length,
      unreadAlerts,
      schedulerEnabled: Boolean(scheduler?.enabled),
      lastAnalysisDate: lastAnalysisDate || new Date()
    });
  } catch (error) {
    console.error('[DashboardController.getStats] Error:', error);
    return res.status(500).json({ error: 'Failed to calculate dashboard statistics.' });
  }
};

exports.getCharts = async (req, res) => {
  try {
    const trends = await Trend.find({}, { trendScore: -1 });

    // Real-time timeline aggregating actual historical observations (with intraday minute bucket when same day)
    const timelineMap = new Map();
    trends.forEach(trend => {
      const history = trend.historicalObservations || [];
      history.forEach(obs => {
        const dt = new Date(obs.date || trend.lastUpdatedAt || Date.now());
        const dateStr = dt.toLocaleString('en-US', {
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        });
        if (!timelineMap.has(dateStr)) {
          timelineMap.set(dateStr, {
            date: dateStr,
            timestamp: dt.getTime(),
            totalMentions: 0,
            averageScore: 0,
            count: 0
          });
        }
        const entry = timelineMap.get(dateStr);
        entry.totalMentions += (obs.mentions || 1);
        entry.averageScore += (obs.score || 50);
        entry.count += 1;
      });
    });

    const growthOverTime = Array.from(timelineMap.values())
      .sort((a, b) => a.timestamp - b.timestamp)
      .slice(-20)
      .map(e => ({
        date: e.date,
        mentions: e.totalMentions,
        averageScore: Math.round(e.averageScore / (e.count || 1))
      }));

    const statusCounts = {
      NEW: 0,
      STRENGTHENING: 0,
      STABLE: 0,
      DECLINING: 0,
      FADING: 0
    };
    trends.forEach(t => {
      const st = t.trendStatus || 'NEW';
      if (statusCounts[st] !== undefined) statusCounts[st]++;
      else statusCounts.NEW++;
    });

    const statusComparison = [
      { name: 'Emerging (New)', count: statusCounts.NEW, color: '#38bdf8' },
      { name: 'Strengthening', count: statusCounts.STRENGTHENING, color: '#10b981' },
      { name: 'Stable', count: statusCounts.STABLE, color: '#6366f1' },
      { name: 'Declining', count: statusCounts.DECLINING, color: '#f59e0b' },
      { name: 'Fading', count: statusCounts.FADING, color: '#ef4444' }
    ];

    const categoryMap = {};
    trends.forEach(t => {
      const cat = t.category || 'General Tech';
      categoryMap[cat] = (categoryMap[cat] || 0) + 1;
    });

    const categoryDistribution = Object.entries(categoryMap).map(([name, value]) => ({
      name,
      value
    }));

    const topTrendingTopics = trends.slice(0, 6).map((t, index) => ({
      rank: index + 1,
      id: t._id,
      name: t.name,
      category: t.category,
      trendStatus: t.trendStatus,
      trendScore: t.trendScore,
      confidenceScore: t.confidenceScore,
      signalCount: t.signalCount || 1,
      historicalComparison: t.historicalComparison || t.aiSummary
    }));

    return res.json({
      growthOverTime,
      statusComparison,
      categoryDistribution,
      topTrendingTopics
    });
  } catch (error) {
    console.error('[DashboardController.getCharts] Error:', error);
    return res.status(500).json({ error: 'Failed to generate dashboard chart datasets.' });
  }
};

exports.getRecentSignals = async (req, res) => {
  try {
    const limit = parseInt(req.query.limit, 10) || 8;
    const signals = await Signal.find({}, { detectedAt: -1 }, limit);

    const trends = await Trend.find();
    const trendMap = new Map();
    trends.forEach(t => trendMap.set(t.name.toLowerCase(), t.trendStatus));

    const enrichedSignals = signals.map(sig => {
      let matchedStatus = 'NEW';
      for (const [tName, st] of trendMap.entries()) {
        if (sig.title.toLowerCase().includes(tName.split(' ')[0]) || (sig.keywords || []).some(k => tName.includes(k.toLowerCase()))) {
          matchedStatus = st;
          break;
        }
      }

      return {
        id: sig._id,
        topic: sig.title,
        source: sig.sourceName || sig.sourceUrl,
        sourceUrl: sig.sourceUrl,
        category: sig.category,
        detectedAt: sig.detectedAt,
        publishedAt: sig.publishedAt || sig.detectedAt,
        summary: sig.content,
        sentiment: sig.sentiment || 'neutral',
        trendStatus: matchedStatus,
        keywords: sig.keywords || [],
        entities: sig.entities || []
      };
    });

    return res.json(enrichedSignals);
  } catch (error) {
    console.error('[DashboardController.getRecentSignals] Error:', error);
    return res.status(500).json({ error: 'Failed to retrieve recent signals.' });
  }
};
