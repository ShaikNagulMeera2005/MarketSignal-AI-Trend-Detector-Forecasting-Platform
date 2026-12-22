const mongoose = require('mongoose');

// Users
const UserSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['analyst', 'lead_analyst', 'admin'], default: 'analyst' },
  createdAt: { type: Date, default: Date.now }
});

// Sources
const SourceSchema = new mongoose.Schema({
  url: { type: String, required: true },
  name: { type: String },
  sourceType: {
    type: String,
    enum: ['competitor', 'publication', 'product_page', 'tech_blog', 'news', 'social_media', 'rss', 'api_feed', 'general'],
    default: 'publication'
  },
  category: { type: String, default: 'General Tech' },
  active: { type: Boolean, default: true },
  lastScannedAt: { type: Date },
  signalCount: { type: Number, default: 0 },
  notes: { type: String },
  createdAt: { type: Date, default: Date.now }
});

// Signals
const SignalSchema = new mongoose.Schema({
  title: { type: String, required: true },
  content: { type: String, required: true },
  sourceUrl: { type: String, required: true },
  sourceName: { type: String },
  category: { type: String, default: 'Technology' },
  keywords: [{ type: String }],
  entities: [{ type: String }],
  sentiment: { type: String, enum: ['positive', 'neutral', 'negative'], default: 'neutral' },
  detectedAt: { type: Date, default: Date.now },
  publishedAt: { type: Date },
  confidence: { type: Number, default: 85 },
  scanBatchId: { type: String },
  ingestionMethod: { type: String, default: 'live_crawl' }
});

// Trends
const TrendSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: { type: String },
  aiSummary: { type: String },
  historicalComparison: { type: String },
  category: { type: String, default: 'General' },
  trendStatus: {
    type: String,
    enum: ['NEW', 'STRENGTHENING', 'STABLE', 'DECLINING', 'FADING'],
    default: 'NEW'
  },
  trendScore: { type: Number, default: 50 },
  confidenceScore: { type: Number, default: 75 },
  growthRate: { type: Number, default: 0 },
  signalCount: { type: Number, default: 1 },
  historicalObservations: [
    {
      date: { type: Date, default: Date.now },
      mentions: { type: Number, default: 1 },
      score: { type: Number, default: 50 },
      status: { type: String },
      sourceCount: { type: Number, default: 1 },
      summary: { type: String }
    }
  ],
  whyEmerging: { type: String },
  consumerInterest: { type: String },
  competitorActivity: { type: String },
  supportingEvidence: [
    {
      quote: { type: String },
      sourceUrl: { type: String },
      date: { type: Date, default: Date.now }
    }
  ],
  businessOpportunities: [{ type: String }],
  potentialRisks: [{ type: String }],
  notes: [
    {
      author: { type: String },
      authorEmail: { type: String },
      role: { type: String },
      text: { type: String, required: true },
      createdAt: { type: Date, default: Date.now }
    }
  ],
  lastUpdatedAt: { type: Date, default: Date.now }
});

// Reports
const ReportSchema = new mongoose.Schema({
  title: { type: String, required: true },
  reportType: { type: String, default: 'comprehensive' },
  generatedContent: { type: String, required: true },
  structuredData: { type: mongoose.Schema.Types.Mixed },
  generatedAt: { type: Date, default: Date.now },
  generatedBy: { type: String, default: 'MarketSignal AI Engine' },
  metadata: {
    totalSignals: Number,
    totalTrends: Number,
    emergingCount: Number,
    strengtheningCount: Number
  }
});

// Competitors
const CompetitorSchema = new mongoose.Schema({
  name: { type: String, required: true },
  websiteUrl: { type: String, required: true },
  productPages: [{ type: String }],
  industry: { type: String, default: 'Technology' },
  trackingStatus: { type: String, enum: ['active', 'paused'], default: 'active' },
  lastActivitySummary: { type: String },
  lastContentSnapshot: { type: String },
  lastContentHash: { type: String },
  lastDiffSummary: { type: String },
  pageSnapshots: [
    {
      url: { type: String },
      contentHash: { type: String },
      textPreview: { type: String },
      updatedAt: { type: Date, default: Date.now }
    }
  ],
  recentActivities: [
    {
      type: {
        type: String,
        enum: ['launch', 'update', 'announcement', 'campaign', 'feature', 'repositioning'],
        default: 'announcement'
      },
      title: { type: String, required: true },
      description: { type: String },
      detectedAt: { type: Date, default: Date.now },
      sourceUrl: { type: String },
      impactLevel: { type: String, enum: ['high', 'medium', 'low'], default: 'medium' }
    }
  ],
  lastScannedAt: { type: Date, default: Date.now }
});

// Memento Historical Topic Store
const MementoSchema = new mongoose.Schema({
  topicKey: { type: String, required: true, unique: true },
  topicName: { type: String, required: true },
  category: { type: String, default: 'Technology' },
  history: [
    {
      timestamp: { type: Date, default: Date.now },
      mentions: { type: Number, default: 0 },
      trendScore: { type: Number, default: 50 },
      status: { type: String, default: 'NEW' },
      sourceUrls: [{ type: String }],
      aiSummary: { type: String }
    }
  ],
  firstObservedAt: { type: Date, default: Date.now },
  lastObservedAt: { type: Date, default: Date.now },
  currentMentions: { type: Number, default: 0 },
  previousMentions: { type: Number, default: 0 },
  velocityRate: { type: Number, default: 0 }
});

// Persistent Scan Runs (for SSE + Scan History)
const ScanRunSchema = new mongoose.Schema({
  scanId: { type: String, required: true, unique: true },
  keyword: { type: String },
  urls: [{ type: String }],
  categories: [{ type: String }],
  currentStep: { type: Number, default: 1 },
  totalSteps: { type: Number, default: 10 },
  stepName: { type: String },
  progress: { type: Number, default: 0 },
  status: { type: String, enum: ['in_progress', 'completed', 'failed'], default: 'in_progress' },
  logs: [{ type: String }],
  results: { type: mongoose.Schema.Types.Mixed },
  error: { type: String },
  startedAt: { type: Date, default: Date.now },
  completedAt: { type: Date }
});

// Alert Rules (Watchlists & Threshold Triggers)
const AlertRuleSchema = new mongoose.Schema({
  name: { type: String, required: true },
  ruleType: {
    type: String,
    enum: ['trend_status', 'score_threshold', 'keyword_spike', 'competitor_activity'],
    default: 'trend_status'
  },
  keyword: { type: String },
  targetStatus: { type: String, default: 'STRENGTHENING' },
  minScore: { type: Number, default: 75 },
  webhookUrl: { type: String },
  active: { type: Boolean, default: true },
  lastTriggeredAt: { type: Date },
  createdBy: { type: String, default: 'Market Analyst' },
  createdAt: { type: Date, default: Date.now }
});

// Alert Events (Notification Feed)
const AlertEventSchema = new mongoose.Schema({
  ruleId: { type: String },
  ruleName: { type: String },
  severity: { type: String, enum: ['high', 'medium', 'low'], default: 'medium' },
  title: { type: String, required: true },
  message: { type: String, required: true },
  entityType: { type: String, enum: ['trend', 'competitor', 'signal', 'system'], default: 'trend' },
  entityId: { type: String },
  sourceUrl: { type: String },
  read: { type: Boolean, default: false },
  webhookDelivered: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now }
});

// Automated Background Scheduler Config
const ScheduleConfigSchema = new mongoose.Schema({
  key: { type: String, default: 'default', unique: true },
  enabled: { type: Boolean, default: true },
  intervalMinutes: { type: Number, default: 60 },
  scanSources: { type: Boolean, default: true },
  scanCompetitors: { type: Boolean, default: true },
  evaluateAlerts: { type: Boolean, default: true },
  lastRunAt: { type: Date },
  nextRunAt: { type: Date },
  lastRunSummary: { type: String },
  updatedAt: { type: Date, default: Date.now }
});

// Autonomous AI Agent Sessions & Tool Execution Logs
const AgentSessionSchema = new mongoose.Schema({
  title: { type: String, required: true },
  mode: { type: String, enum: ['autonomous', 'chat'], default: 'autonomous' },
  goal: { type: String },
  status: { type: String, enum: ['idle', 'running', 'completed', 'failed'], default: 'idle' },
  messages: [
    {
      role: { type: String, enum: ['user', 'assistant', 'system'], required: true },
      content: { type: String, required: true },
      citations: [{ title: String, url: String }],
      timestamp: { type: Date, default: Date.now }
    }
  ],
  steps: [
    {
      stepNumber: { type: Number },
      thought: { type: String },
      toolName: { type: String },
      toolArgs: { type: mongoose.Schema.Types.Mixed },
      observation: { type: String },
      status: { type: String, enum: ['running', 'completed', 'failed'], default: 'completed' },
      timestamp: { type: Date, default: Date.now }
    }
  ],
  finalSummary: { type: String },
  createdBy: { type: String, default: 'Market Analyst' },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

module.exports = {
  UserSchema,
  SourceSchema,
  SignalSchema,
  TrendSchema,
  ReportSchema,
  CompetitorSchema,
  MementoSchema,
  ScanRunSchema,
  AlertRuleSchema,
  AlertEventSchema,
  ScheduleConfigSchema,
  AgentSessionSchema
};
