const { getDBState } = require('../config/db');
const firecrawlService = require('../services/firecrawlService');
const mementoService = require('../services/mementoService');
const llmService = require('../services/llmService');
const configService = require('../services/configService');
const schedulerService = require('../services/schedulerService');
const { purgeDemoAndSyncLive } = require('../services/bootstrapService');
const { seedInitialData } = require('../seed/seedData');

exports.getSystemStatus = async (req, res) => {
  try {
    const db = getDBState();
    const firecrawl = firecrawlService.getStatus();
    const memento = mementoService.getStatus();
    const llm = llmService.getStatus();
    const config = configService.getConfig();
    const scheduler = await schedulerService.getStatus();

    return res.json({
      database: {
        status: 'online',
        mode: db.mode,
        isMongoose: db.isMongoose,
        uri: db.uri ? db.uri.replace(/\/\/.*@/, '//***:***@') : 'Local Embedded Persistent Repository'
      },
      integrations: {
        firecrawl,
        memento,
        llm
      },
      config,
      scheduler,
      environment: {
        nodeVersion: process.version,
        uptimeSeconds: Math.floor(process.uptime()),
        timestamp: new Date().toISOString(),
        realTimeMode: true
      }
    });
  } catch (error) {
    console.error('[SystemController.getSystemStatus] Error:', error);
    return res.status(500).json({ error: 'Failed to retrieve system status.' });
  }
};

exports.updateKeys = async (req, res) => {
  try {
    const {
      firecrawlApiKey,
      geminiApiKey,
      openaiApiKey,
      preferredLlmProvider,
      geminiModel,
      openaiModel,
      defaultWebhookUrl
    } = req.body;

    const updatedConfig = configService.saveRuntimeSettings({
      firecrawlApiKey,
      geminiApiKey,
      openaiApiKey,
      preferredLlmProvider,
      geminiModel,
      openaiModel,
      defaultWebhookUrl
    });

    firecrawlService.refreshKey();
    llmService.refreshConfig();

    return res.json({
      message: 'API configuration saved & persisted successfully.',
      config: updatedConfig,
      status: {
        firecrawl: firecrawlService.getStatus(),
        llm: llmService.getStatus()
      }
    });
  } catch (error) {
    console.error('[SystemController.updateKeys] Error:', error);
    return res.status(500).json({ error: 'Failed to update API configurations.' });
  }
};

exports.liveSync = async (req, res) => {
  try {
    const result = await purgeDemoAndSyncLive();
    return res.json({
      message: 'Purged static/demo records and completed real-time live market sync!',
      result
    });
  } catch (error) {
    console.error('[SystemController.liveSync] Error:', error);
    return res.status(500).json({ error: 'Failed to execute live market sync.' });
  }
};

exports.resetSeedData = async (req, res) => {
  try {
    const result = await seedInitialData(true);
    return res.json({
      message: 'MarketSignal AI intelligence registry reset.',
      result
    });
  } catch (error) {
    console.error('[SystemController.resetSeedData] Error:', error);
    return res.status(500).json({ error: 'Failed to reset seed data.' });
  }
};
