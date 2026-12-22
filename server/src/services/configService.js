const fs = require('fs');
const path = require('path');

const ENV_PATH = path.join(__dirname, '..', '..', '.env');
const CONFIG_JSON_PATH = path.join(__dirname, '..', 'data', 'runtime_config.json');

class ConfigService {
  constructor() {
    this.config = this._loadConfig();
    this._applyToProcessEnv();
  }

  _loadConfig() {
    const defaults = {
      preferredLlmProvider: process.env.PREFERRED_LLM_PROVIDER || 'auto',
      geminiModel: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
      openaiModel: process.env.OPENAI_MODEL || 'gpt-4o-mini',
      defaultWebhookUrl: process.env.DEFAULT_WEBHOOK_URL || ''
    };

    try {
      if (fs.existsSync(CONFIG_JSON_PATH)) {
        const stored = JSON.parse(fs.readFileSync(CONFIG_JSON_PATH, 'utf8'));
        return { ...defaults, ...stored };
      }
    } catch (err) {
      console.warn('[ConfigService] Failed reading runtime_config.json:', err.message);
    }
    return defaults;
  }

  _applyToProcessEnv() {
    if (this.config.preferredLlmProvider) {
      process.env.PREFERRED_LLM_PROVIDER = this.config.preferredLlmProvider;
    }
    if (this.config.geminiModel) {
      process.env.GEMINI_MODEL = this.config.geminiModel;
    }
    if (this.config.openaiModel) {
      process.env.OPENAI_MODEL = this.config.openaiModel;
    }
    if (this.config.defaultWebhookUrl !== undefined) {
      process.env.DEFAULT_WEBHOOK_URL = this.config.defaultWebhookUrl;
    }
  }

  getConfig() {
    return {
      ...this.config,
      hasFirecrawlKey: Boolean(process.env.FIRECRAWL_API_KEY && process.env.FIRECRAWL_API_KEY.trim().length > 5),
      hasGeminiKey: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 10),
      hasOpenaiKey: Boolean(process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY.trim().length > 10),
      maskedKeys: {
        firecrawlApiKey: this._mask(process.env.FIRECRAWL_API_KEY),
        geminiApiKey: this._mask(process.env.GEMINI_API_KEY),
        openaiApiKey: this._mask(process.env.OPENAI_API_KEY)
      }
    };
  }

  _mask(val) {
    if (!val || val.trim().length < 8) return val ? 'configured' : '';
    const trimmed = val.trim();
    return `${trimmed.slice(0, 4)}••••${trimmed.slice(-4)}`;
  }

  saveRuntimeSettings({
    firecrawlApiKey,
    geminiApiKey,
    openaiApiKey,
    preferredLlmProvider,
    geminiModel,
    openaiModel,
    defaultWebhookUrl
  }) {
    const envUpdates = {};

    if (typeof firecrawlApiKey === 'string' && firecrawlApiKey.trim() !== '') {
      process.env.FIRECRAWL_API_KEY = firecrawlApiKey.trim();
      envUpdates.FIRECRAWL_API_KEY = firecrawlApiKey.trim();
    } else if (firecrawlApiKey === '') {
      process.env.FIRECRAWL_API_KEY = '';
      envUpdates.FIRECRAWL_API_KEY = '';
    }

    if (typeof geminiApiKey === 'string' && geminiApiKey.trim() !== '') {
      process.env.GEMINI_API_KEY = geminiApiKey.trim();
      envUpdates.GEMINI_API_KEY = geminiApiKey.trim();
    } else if (geminiApiKey === '') {
      process.env.GEMINI_API_KEY = '';
      envUpdates.GEMINI_API_KEY = '';
    }

    if (typeof openaiApiKey === 'string' && openaiApiKey.trim() !== '') {
      process.env.OPENAI_API_KEY = openaiApiKey.trim();
      envUpdates.OPENAI_API_KEY = openaiApiKey.trim();
    } else if (openaiApiKey === '') {
      process.env.OPENAI_API_KEY = '';
      envUpdates.OPENAI_API_KEY = '';
    }

    if (preferredLlmProvider) {
      this.config.preferredLlmProvider = preferredLlmProvider;
      envUpdates.PREFERRED_LLM_PROVIDER = preferredLlmProvider;
    }
    if (geminiModel) {
      this.config.geminiModel = geminiModel;
      envUpdates.GEMINI_MODEL = geminiModel;
    }
    if (openaiModel) {
      this.config.openaiModel = openaiModel;
      envUpdates.OPENAI_MODEL = openaiModel;
    }
    if (typeof defaultWebhookUrl === 'string') {
      this.config.defaultWebhookUrl = defaultWebhookUrl.trim();
      envUpdates.DEFAULT_WEBHOOK_URL = defaultWebhookUrl.trim();
    }

    this._applyToProcessEnv();
    this._persistRuntimeJson();
    this._persistEnvFile(envUpdates);

    return this.getConfig();
  }

  _persistRuntimeJson() {
    try {
      const dir = path.dirname(CONFIG_JSON_PATH);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(CONFIG_JSON_PATH, JSON.stringify(this.config, null, 2), 'utf8');
    } catch (err) {
      console.warn('[ConfigService] Could not persist runtime_config.json:', err.message);
    }
  }

  _persistEnvFile(updates) {
    if (!updates || Object.keys(updates).length === 0) return;
    if (process.env.NODE_ENV === 'production') {
      // In production cloud environments, host environment variables are the source of truth
      return;
    }
    try {
      let content = fs.existsSync(ENV_PATH) ? fs.readFileSync(ENV_PATH, 'utf8') : '';
      const lines = content.split(/\r?\n/);

      for (const [key, value] of Object.entries(updates)) {
        const idx = lines.findIndex(line => line.startsWith(`${key}=`));
        const entry = `${key}=${value}`;
        if (idx >= 0) {
          lines[idx] = entry;
        } else {
          lines.push(entry);
        }
      }

      fs.writeFileSync(ENV_PATH, lines.join('\n'), 'utf8');
    } catch (err) {
      console.warn('[ConfigService] Could not update .env file:', err.message);
    }
  }
}

module.exports = new ConfigService();
