const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const {
  User,
  Source,
  Signal,
  Trend,
  Report,
  Competitor,
  Memento,
  ScanRun,
  AlertRule,
  AlertEvent
} = require('../models/repository');
const mementoService = require('./mementoService');
const schedulerService = require('./schedulerService');

const LIVE_DEFAULT_SOURCES = [
  {
    url: 'https://news.ycombinator.com',
    name: 'Hacker News AI & Tech (Live API)',
    sourceType: 'api_feed',
    category: 'Developer & Tech Signals',
    active: true,
    notes: 'Real-time Hacker News Algolia API feed.'
  },
  {
    url: 'https://techcrunch.com/category/artificial-intelligence/feed/',
    name: 'TechCrunch AI (Live RSS)',
    sourceType: 'rss',
    category: 'AI & Startups',
    active: true,
    notes: 'Official TechCrunch Artificial Intelligence RSS feed.'
  },
  {
    url: 'https://news.google.com/rss/search?q=artificial+intelligence+OR+AI+agents&hl=en-US&gl=US&ceid=US:en',
    name: 'Google News AI & Agents (Live RSS)',
    sourceType: 'rss',
    category: 'Global News',
    active: true,
    notes: 'Real-time global AI industry news RSS feed.'
  },
  {
    url: 'https://venturebeat.com/category/ai/feed/',
    name: 'VentureBeat AI (Live RSS)',
    sourceType: 'rss',
    category: 'Enterprise AI',
    active: true,
    notes: 'Official VentureBeat AI RSS feed.'
  },
  {
    url: 'https://github.com/trending',
    name: 'GitHub AI Repositories (Live API)',
    sourceType: 'api_feed',
    category: 'Open-Source Velocity',
    active: true,
    notes: 'Real-time GitHub API trending AI repositories.'
  }
];

const LIVE_DEFAULT_COMPETITORS = [
  {
    name: 'OpenAI',
    websiteUrl: 'https://openai.com/news',
    productPages: ['https://openai.com/api'],
    industry: 'Foundation Models & AI',
    trackingStatus: 'active',
    lastActivitySummary: 'Initialized for real-time tracking. Run scan or automated sweep for live updates.',
    recentActivities: []
  },
  {
    name: 'Anthropic',
    websiteUrl: 'https://www.anthropic.com/news',
    productPages: ['https://www.anthropic.com/claude'],
    industry: 'Enterprise AI & Safety',
    trackingStatus: 'active',
    lastActivitySummary: 'Initialized for real-time tracking. Run scan or automated sweep for live updates.',
    recentActivities: []
  },
  {
    name: 'Perplexity',
    websiteUrl: 'https://www.perplexity.ai',
    productPages: ['https://www.perplexity.ai/hub'],
    industry: 'AI Search & Agentic Commerce',
    trackingStatus: 'active',
    lastActivitySummary: 'Initialized for real-time tracking. Run scan or automated sweep for live updates.',
    recentActivities: []
  }
];

async function ensureDefaultAdminUser() {
  const existingUsers = await User.countDocuments();
  if (existingUsers === 0) {
    const email = (process.env.DEFAULT_ADMIN_EMAIL || 'analyst@marketsignal.ai').toLowerCase().trim();
    let password = process.env.DEFAULT_ADMIN_PASSWORD;
    let generated = false;
    if (!password) {
      if (process.env.NODE_ENV === 'production') {
        password = crypto.randomBytes(12).toString('base64url');
        generated = true;
      } else {
        password = 'Analyst2026!';
      }
    }
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);
    await User.create({
      name: 'Dr. Evelyn Vance (Lead Analyst)',
      email,
      passwordHash,
      role: 'lead_analyst',
      createdAt: new Date()
    });
    if (generated) {
      console.log(`👤 [Bootstrap] Created initial Lead Analyst account: ${email} | Temporary password: ${password}`);
    } else {
      console.log(`👤 [Bootstrap] Created initial Lead Analyst account (${email}).`);
    }
  }
}

async function ensureDefaultLiveSourcesAndCompetitors() {
  const srcCount = await Source.countDocuments();
  if (srcCount === 0) {
    for (const src of LIVE_DEFAULT_SOURCES) {
      await Source.create({ ...src, signalCount: 0, lastScannedAt: null, createdAt: new Date() });
    }
    console.log(`📡 [Bootstrap] Registered ${LIVE_DEFAULT_SOURCES.length} real-time live sources.`);
  }

  const compCount = await Competitor.countDocuments();
  if (compCount === 0) {
    for (const comp of LIVE_DEFAULT_COMPETITORS) {
      await Competitor.create({ ...comp, lastScannedAt: null });
    }
    console.log(`🛡️ [Bootstrap] Registered ${LIVE_DEFAULT_COMPETITORS.length} live competitors.`);
  }

  const ruleCount = await AlertRule.countDocuments();
  if (ruleCount === 0) {
    await AlertRule.create({
      name: 'High-Momentum Trend Alert (Score >= 75)',
      ruleType: 'score_threshold',
      keyword: '',
      minScore: 75,
      active: true,
      createdBy: 'System',
      createdAt: new Date()
    });
    await AlertRule.create({
      name: 'Competitor Major Launch Watch',
      ruleType: 'competitor_activity',
      keyword: '',
      active: true,
      createdBy: 'System',
      createdAt: new Date()
    });
  }
}

async function bootstrapLiveEnvironment() {
  try {
    await ensureDefaultAdminUser();
    await ensureDefaultLiveSourcesAndCompetitors();
    await schedulerService.start();

    const trendsCount = await Trend.countDocuments();
    if (trendsCount === 0) {
      console.log('🌐 [Bootstrap] Fresh database detected — triggering initial real-time market sync in background...');
      setImmediate(() => {
        schedulerService.runSweepNow('initial_live_sync').catch(err => {
          console.warn('[Bootstrap] Initial live sync warning:', err.message);
        });
      });
    }
  } catch (err) {
    console.error('[Bootstrap] Live environment initialization error:', err);
  }
}

async function purgeDemoAndSyncLive() {
  console.log('🧹 [LiveSync] Clearing static/demo records and synchronizing with real-time web feeds...');
  await Source.deleteMany();
  await Signal.deleteMany();
  await Trend.deleteMany();
  await Report.deleteMany();
  await Competitor.deleteMany();
  await Memento.deleteMany();
  await ScanRun.deleteMany();
  await AlertEvent.deleteMany();
  await mementoService.clearAllFileMemory();

  await ensureDefaultAdminUser();
  await ensureDefaultLiveSourcesAndCompetitors();

  const sweepResult = await schedulerService.runSweepNow('live_sync');
  return {
    purged: true,
    ...sweepResult
  };
}

module.exports = {
  bootstrapLiveEnvironment,
  purgeDemoAndSyncLive,
  ensureDefaultAdminUser,
  ensureDefaultLiveSourcesAndCompetitors
};
