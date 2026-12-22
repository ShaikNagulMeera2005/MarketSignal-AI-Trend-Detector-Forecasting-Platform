const { v4: uuidv4 } = require('uuid');
const { EventEmitter } = require('events');
const firecrawlService = require('./firecrawlService');
const mementoService = require('./mementoService');
const llmService = require('./llmService');
const alertService = require('./alertService');
const { Trend, Signal, Source, ScanRun } = require('../models/repository');

const activeScans = new Map();
const pipelineEmitter = new EventEmitter();
pipelineEmitter.setMaxListeners(100);

class TrendPipeline {
  getEmitter() {
    return pipelineEmitter;
  }

  async getScanStatus(scanId) {
    if (activeScans.has(scanId)) {
      return activeScans.get(scanId);
    }
    return await ScanRun.findOne({ scanId });
  }

  async getRecentScans(limit = 15) {
    return await ScanRun.find({}, { startedAt: -1 }, limit);
  }

  async runPipeline({ scanId = uuidv4(), keyword = '', urls = [], categories = [], includeLiveSearch = true }) {
    const scanState = {
      scanId,
      keyword: keyword || 'Emerging Technology & AI',
      urls,
      categories,
      currentStep: 1,
      totalSteps: 10,
      stepName: 'Step 1: Initializing Real-Time Market Scan Targets',
      progress: 10,
      status: 'in_progress',
      startedAt: new Date().toISOString(),
      logs: [],
      results: null,
      error: null
    };

    activeScans.set(scanId, scanState);
    await ScanRun.create({ ...scanState }).catch(() => {});

    const emitUpdate = (eventType = 'progress') => {
      pipelineEmitter.emit(scanId, { type: eventType, scan: { ...scanState } });
    };

    const log = (msg) => {
      const entry = `[${new Date().toLocaleTimeString()}] ${msg}`;
      scanState.logs.push(entry);
      console.log(`[TrendPipeline:${scanId}] ${entry}`);
      emitUpdate('progress');
    };

    try {
      // Step 1: Verify & sanitize targets
      log(`Target keyword: "${scanState.keyword}"`);
      log(`Received ${urls.length} target URL(s) and ${categories.length} category filter(s).`);
      scanState.currentStep = 1;
      scanState.stepName = 'Step 1: Targets Verified & Sanitized';
      scanState.progress = 10;
      emitUpdate('progress');

      const targetUrls = (urls || []).length > 0
        ? urls.filter(u => u && u.startsWith('http'))
        : [
            'https://news.ycombinator.com',
            'https://techcrunch.com/category/artificial-intelligence/feed/',
            `https://news.google.com/rss/search?q=${encodeURIComponent(scanState.keyword)}&hl=en-US&gl=US&ceid=US:en`
          ];

      // Step 2: Crawl URLs + real-time public web feeds
      scanState.currentStep = 2;
      scanState.stepName = 'Step 2: Crawling Live Web, RSS, HN & GitHub Feeds';
      scanState.progress = 20;
      log(`Step 2: Dispatching live crawlers across ${targetUrls.length} URL(s)${includeLiveSearch ? ' + real-time news/HN/GitHub search' : ''}...`);

      const crawlPromise = firecrawlService.crawlUrls(targetUrls, { keyword: scanState.keyword });
      const liveSearchPromise = includeLiveSearch
        ? firecrawlService.searchLiveWeb(scanState.keyword, { limit: 8 })
        : Promise.resolve([]);

      const [urlResults, liveSearchResults] = await Promise.all([crawlPromise, liveSearchPromise]);
      const crawlResults = [...urlResults, ...liveSearchResults].filter(r => r && r.success);

      const totalArticles = crawlResults.reduce((sum, r) => sum + (r.articles?.length || 1), 0);
      log(`Retrieved ${crawlResults.length} live feed responses (${totalArticles} real-time stories/documents).`);

      if (crawlResults.length === 0) {
        throw new Error('All target URLs and live feeds failed to return readable content. Check connectivity or target URLs.');
      }

      // Step 3: Clean and structure
      scanState.currentStep = 3;
      scanState.stepName = 'Step 3: Cleaning & Structuring Live Content';
      scanState.progress = 30;
      log(`Step 3: Normalizing ${totalArticles} extracted stories, timestamps, and source links...`);

      const structuredDocs = crawlResults.map(r => ({
        url: r.url,
        title: r.title,
        source: r.source,
        success: r.success,
        content: (r.content || '').slice(0, 3500),
        articles: r.articles || [],
        metadata: r.metadata
      }));

      // Step 4: Transmit to LLM / NLP Engine
      scanState.currentStep = 4;
      scanState.stepName = 'Step 4: Transmitting Live Corpus to Intelligence Engine';
      scanState.progress = 40;
      log(`Step 4: Routing live corpus to ${llmService.getStatus().provider}...`);

      // Step 5: Extract signals & candidate topics
      scanState.currentStep = 5;
      scanState.stepName = 'Step 5: Extracting Signals, Entities & Candidate Themes';
      scanState.progress = 50;
      log(`Step 5: Identifying entities, keyphrases, sentiment, and emerging topic clusters...`);

      const extraction = await llmService.extractSignalsAndTopics(structuredDocs, scanState.keyword);
      const rawSignals = extraction.signals || [];
      const candidateTopics = extraction.candidateTopics || [];
      log(`Extracted ${rawSignals.length} verified signals across ${candidateTopics.length} real-time topic cluster(s).`);

      // Step 6: Query Memento Historical Memory
      scanState.currentStep = 6;
      scanState.stepName = 'Step 6: Querying Memento Historical Memory';
      scanState.progress = 60;
      log(`Step 6: Checking Memento memory baselines for ${candidateTopics.length} candidate topic(s)...`);

      // Step 7: Compare & evaluate trajectory
      scanState.currentStep = 7;
      scanState.stepName = 'Step 7: Calculating Historical Trajectory & Velocity';
      scanState.progress = 70;
      log(`Step 7: Computing NEW / STRENGTHENING / STABLE / DECLINING / FADING deltas...`);

      const trendEvaluations = [];
      for (const topic of candidateTopics) {
        const evalResult = await mementoService.compareAndEvaluate(topic.name, {
          mentions: topic.estimatedMentions || 3,
          trendScore: 70,
          sourceUrls: topic.sourceUrls || [],
          summary: topic.description,
          category: topic.category
        });
        trendEvaluations.push({ topic, evalResult });
        log(`[Memento] "${topic.name}" -> [${evalResult.status}] ${evalResult.historicalComparison}`);
      }

      // Step 8: Deep AI synthesis
      scanState.currentStep = 8;
      scanState.stepName = 'Step 8: Synthesizing Evidence-Backed Trend Insights';
      scanState.progress = 80;
      log(`Step 8: Synthesizing evidence quotes, competitor entities, opportunities, and risks...`);

      const analyzedTrends = [];
      for (const item of trendEvaluations) {
        const topicTerms = item.topic.name.toLowerCase().split(/\s+/).filter(w => w.length > 2);
        const relatedSignals = rawSignals.filter(s => {
          const hay = `${s.title} ${s.content} ${(s.keywords || []).join(' ')}`.toLowerCase();
          return topicTerms.some(t => hay.includes(t)) || s.category === item.topic.category;
        });

        const fullTrend = await llmService.synthesizeTrendAnalysis(
          item.topic,
          item.evalResult,
          relatedSignals.length > 0 ? relatedSignals : rawSignals.slice(0, 6)
        );
        analyzedTrends.push(fullTrend);
      }

      // Step 9: Persist results & evaluate alerts
      scanState.currentStep = 9;
      scanState.stepName = 'Step 9: Persisting Signals, Trends, Sources & Alerts';
      scanState.progress = 90;
      log(`Step 9: Saving deduplicated signals and updating ${analyzedTrends.length} trends in database...`);

      const savedSignals = [];
      for (const sig of rawSignals) {
        const existingSig = await Signal.findOne({ sourceUrl: sig.sourceUrl, title: sig.title });
        if (!existingSig) {
          const created = await Signal.create({
            ...sig,
            scanBatchId: scanId,
            publishedAt: sig.publishedAt ? new Date(sig.publishedAt) : new Date(),
            detectedAt: new Date()
          });
          savedSignals.push(created);
        } else {
          savedSignals.push(existingSig);
        }
      }

      const savedTrends = [];
      for (const tr of analyzedTrends) {
        const existingTrend = await Trend.findOne({ name: tr.name });
        const observationEntry = {
          date: new Date(),
          mentions: tr.signalCount || 1,
          score: tr.trendScore || 65,
          status: tr.trendStatus,
          sourceCount: targetUrls.length,
          summary: tr.aiSummary
        };

        if (existingTrend) {
          const updatedHist = [...(existingTrend.historicalObservations || []), observationEntry].slice(-40);
          const updated = await Trend.findByIdAndUpdate(existingTrend._id, {
            ...tr,
            historicalObservations: updatedHist,
            notes: existingTrend.notes || [],
            lastUpdatedAt: new Date()
          });
          savedTrends.push(updated);
        } else {
          const created = await Trend.create({
            ...tr,
            historicalObservations: [observationEntry],
            notes: [],
            lastUpdatedAt: new Date()
          });
          savedTrends.push(created);
        }
      }

      for (const u of targetUrls) {
        const existingSource = await Source.findOne({ url: u });
        if (existingSource) {
          await Source.findByIdAndUpdate(existingSource._id, {
            lastScannedAt: new Date(),
            signalCount: (existingSource.signalCount || 0) + Math.max(1, Math.round(savedSignals.length / Math.max(1, targetUrls.length)))
          });
        } else {
          const domain = u.replace(/https?:\/\//i, '').split('/')[0];
          await Source.create({
            url: u,
            name: domain,
            sourceType: u.includes('rss') || u.includes('feed') ? 'rss' : 'publication',
            category: categories[0] || 'Technology',
            active: true,
            lastScannedAt: new Date(),
            signalCount: savedSignals.length,
            createdAt: new Date()
          });
        }
      }

      const triggeredAlerts = await alertService.evaluateTrendsAndSignals(savedTrends, savedSignals);
      if (triggeredAlerts.length > 0) {
        log(`🔔 Triggered ${triggeredAlerts.length} watchlist alert(s)!`);
      }

      // Step 10: Complete
      scanState.currentStep = 10;
      scanState.stepName = 'Step 10: Live Scan Complete – Dashboard Updated';
      scanState.progress = 100;
      scanState.status = 'completed';
      scanState.completedAt = new Date().toISOString();
      scanState.results = {
        totalSignals: savedSignals.length,
        totalTrends: savedTrends.length,
        alertsTriggered: triggeredAlerts.length,
        trends: savedTrends,
        signals: savedSignals.slice(0, 20),
        monitoredSources: targetUrls
      };

      await ScanRun.findOneAndUpdate({ scanId }, {
        currentStep: scanState.currentStep,
        stepName: scanState.stepName,
        progress: 100,
        status: 'completed',
        logs: scanState.logs,
        results: {
          totalSignals: savedSignals.length,
          totalTrends: savedTrends.length,
          alertsTriggered: triggeredAlerts.length
        },
        completedAt: new Date()
      });

      log(`✅ Live pipeline completed! Processed ${savedSignals.length} real-time signals across ${savedTrends.length} trends.`);
      emitUpdate('complete');
      return scanState;
    } catch (err) {
      console.error(`[TrendPipeline:${scanId}] Error:`, err);
      scanState.status = 'failed';
      scanState.error = err.message;
      scanState.logs.push(`[ERROR] ${err.message}`);
      await ScanRun.findOneAndUpdate({ scanId }, {
        status: 'failed',
        error: err.message,
        logs: scanState.logs,
        completedAt: new Date()
      }).catch(() => {});
      emitUpdate('error');
      return scanState;
    }
  }
}

module.exports = new TrendPipeline();
