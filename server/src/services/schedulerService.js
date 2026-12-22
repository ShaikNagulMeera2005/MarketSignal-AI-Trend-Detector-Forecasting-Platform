const { ScheduleConfig, Source, Competitor, Trend, Signal } = require('../models/repository');
const firecrawlService = require('./firecrawlService');
const llmService = require('./llmService');
const mementoService = require('./mementoService');
const alertService = require('./alertService');

class SchedulerService {
  constructor() {
    this.timer = null;
    this.isRunning = false;
  }

  async ensureConfig() {
    let config = await ScheduleConfig.findOne({ key: 'default' });
    if (!config) {
      const now = new Date();
      config = await ScheduleConfig.create({
        key: 'default',
        enabled: true,
        intervalMinutes: 60,
        scanSources: true,
        scanCompetitors: true,
        evaluateAlerts: true,
        lastRunAt: null,
        nextRunAt: new Date(now.getTime() + 60 * 60000),
        lastRunSummary: 'Scheduler initialized; awaiting first automated sweep.',
        updatedAt: now
      });
    }
    return config;
  }

  async start() {
    await this.ensureConfig();
    if (this.timer) clearInterval(this.timer);

    // Check every 60 seconds whether a scheduled sweep is due
    this.timer = setInterval(async () => {
      try {
        const cfg = await this.ensureConfig();
        if (!cfg.enabled || this.isRunning) return;
        const nextTs = cfg.nextRunAt ? new Date(cfg.nextRunAt).getTime() : 0;
        if (Date.now() >= nextTs) {
          await this.runSweepNow('scheduled');
        }
      } catch (err) {
        console.warn('[SchedulerService] Tick error:', err.message);
      }
    }, 60 * 1000);

    console.log('⏱️ [SchedulerService] Automated real-time background scheduler started.');
  }

  stop() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  async getStatus() {
    const config = await this.ensureConfig();
    return {
      ...config,
      isRunning: this.isRunning
    };
  }

  async updateConfig({ enabled, intervalMinutes, scanSources, scanCompetitors, evaluateAlerts }) {
    const current = await this.ensureConfig();
    const newInterval = intervalMinutes !== undefined ? Math.max(5, Math.min(1440, Number(intervalMinutes))) : current.intervalMinutes;
    const isEnabled = enabled !== undefined ? Boolean(enabled) : current.enabled;
    const nextRunAt = isEnabled ? new Date(Date.now() + newInterval * 60000) : null;

    const updated = await ScheduleConfig.findOneAndUpdate(
      { key: 'default' },
      {
        enabled: isEnabled,
        intervalMinutes: newInterval,
        scanSources: scanSources !== undefined ? Boolean(scanSources) : current.scanSources,
        scanCompetitors: scanCompetitors !== undefined ? Boolean(scanCompetitors) : current.scanCompetitors,
        evaluateAlerts: evaluateAlerts !== undefined ? Boolean(evaluateAlerts) : current.evaluateAlerts,
        nextRunAt,
        updatedAt: new Date()
      },
      { new: true }
    );

    return { ...updated, isRunning: this.isRunning };
  }

  async runSweepNow(trigger = 'manual') {
    if (this.isRunning) {
      return { alreadyRunning: true, message: 'A scheduled sweep is already in progress.' };
    }

    this.isRunning = true;
    const cfg = await this.ensureConfig();
    const startedAt = new Date();
    let signalsAdded = 0;
    let trendsUpdated = 0;
    let competitorsScanned = 0;
    let alertsTriggered = 0;

    try {
      console.log(`🔄 [SchedulerService] Starting ${trigger} live market intelligence sweep...`);

      // 1. Scan Active Sources
      if (cfg.scanSources) {
        const activeSources = await Source.find({ active: true });
        if (activeSources.length > 0) {
          const urls = activeSources.map(s => s.url).slice(0, 12);
          const crawlResults = await firecrawlService.crawlUrls(urls);
          const validCrawls = crawlResults.filter(r => r && r.success);

          if (validCrawls.length > 0) {
            const extraction = await llmService.extractSignalsAndTopics(validCrawls, '');
            const savedSignals = [];

            for (const sig of (extraction.signals || []).slice(0, 30)) {
              const dup = await Signal.findOne({ sourceUrl: sig.sourceUrl, title: sig.title });
              if (!dup) {
                const created = await Signal.create({
                  ...sig,
                  publishedAt: sig.publishedAt ? new Date(sig.publishedAt) : new Date(),
                  detectedAt: new Date()
                });
                savedSignals.push(created);
                signalsAdded++;
              }
            }

            const savedTrends = [];
            for (const topic of (extraction.candidateTopics || []).slice(0, 6)) {
              const evalResult = await mementoService.compareAndEvaluate(topic.name, {
                mentions: topic.estimatedMentions || 2,
                trendScore: 70,
                sourceUrls: topic.sourceUrls || [],
                summary: topic.description,
                category: topic.category
              });
              const related = savedSignals.length > 0 ? savedSignals : (extraction.signals || []).slice(0, 5);
              const synthesized = await llmService.synthesizeTrendAnalysis(topic, evalResult, related);

              const existing = await Trend.findOne({ name: synthesized.name });
              const obs = {
                date: new Date(),
                mentions: synthesized.signalCount || 1,
                score: synthesized.trendScore || 65,
                status: synthesized.trendStatus,
                sourceCount: validCrawls.length,
                summary: synthesized.aiSummary
              };
              if (existing) {
                const upd = await Trend.findByIdAndUpdate(existing._id, {
                  ...synthesized,
                  historicalObservations: [...(existing.historicalObservations || []), obs].slice(-40),
                  notes: existing.notes || [],
                  lastUpdatedAt: new Date()
                });
                savedTrends.push(upd);
              } else {
                const created = await Trend.create({
                  ...synthesized,
                  historicalObservations: [obs],
                  notes: [],
                  lastUpdatedAt: new Date()
                });
                savedTrends.push(created);
              }
              trendsUpdated++;
            }

            for (const src of activeSources) {
              await Source.findByIdAndUpdate(src._id, { lastScannedAt: new Date() });
            }

            if (cfg.evaluateAlerts && (savedTrends.length > 0 || savedSignals.length > 0)) {
              const alertRes = await alertService.evaluateTrendsAndSignals(savedTrends, savedSignals);
              alertsTriggered += alertRes.length;
            }
          }
        }
      }

      // 2. Scan Active Competitors
      if (cfg.scanCompetitors) {
        const competitors = await Competitor.find({ trackingStatus: 'active' });
        for (const comp of competitors.slice(0, 6)) {
          try {
            const pages = [comp.websiteUrl, ...(comp.productPages || [])].filter(Boolean);
            const scrapes = await firecrawlService.crawlUrls(pages.slice(0, 4), { keyword: comp.name });
            const primary = scrapes.find(s => s && s.success) || scrapes[0];
            if (!primary) continue;

            const combinedText = scrapes.filter(s => s?.content).map(s => s.content).join('\n\n');
            const diffResult = llmService.computePageDiff(comp.lastContentSnapshot || '', combinedText);
            const newsRes = await firecrawlService.searchGoogleNews(comp.name, 5);
            const analysis = await llmService.analyzeCompetitorChanges(
              comp.name,
              primary,
              comp.lastActivitySummary,
              diffResult,
              newsRes.articles || []
            );

            const newActivities = (analysis.activities || []).map(a => ({
              ...a,
              detectedAt: new Date()
            }));

            const updatedComp = await Competitor.findByIdAndUpdate(comp._id, {
              lastActivitySummary: analysis.summary || comp.lastActivitySummary,
              lastContentSnapshot: combinedText.slice(0, 12000),
              lastContentHash: primary.contentHash || '',
              lastDiffSummary: diffResult.hasPreviousSnapshot
                ? `+${diffResult.addedCount} added / -${diffResult.removedCount} removed`
                : 'Initial baseline snapshot captured',
              recentActivities: [...newActivities, ...(comp.recentActivities || [])].slice(0, 20),
              lastScannedAt: new Date()
            });
            competitorsScanned++;

            if (cfg.evaluateAlerts && newActivities.length > 0) {
              const compAlerts = await alertService.evaluateCompetitorUpdate(updatedComp, newActivities);
              alertsTriggered += compAlerts.length;
            }
          } catch (compErr) {
            console.warn(`[SchedulerService] Competitor ${comp.name} error:`, compErr.message);
          }
        }
      }

      const summary = `${trigger.toUpperCase()} sweep finished in ${Math.round((Date.now() - startedAt.getTime()) / 1000)}s: +${signalsAdded} signals, ${trendsUpdated} trends updated, ${competitorsScanned} competitors checked, ${alertsTriggered} alert(s).`;
      const nextRunAt = cfg.enabled ? new Date(Date.now() + (cfg.intervalMinutes || 60) * 60000) : null;

      await ScheduleConfig.findOneAndUpdate(
        { key: 'default' },
        {
          lastRunAt: new Date(),
          nextRunAt,
          lastRunSummary: summary,
          updatedAt: new Date()
        }
      );

      console.log(`✅ [SchedulerService] ${summary}`);
      return {
        success: true,
        summary,
        signalsAdded,
        trendsUpdated,
        competitorsScanned,
        alertsTriggered
      };
    } finally {
      this.isRunning = false;
    }
  }
}

module.exports = new SchedulerService();
