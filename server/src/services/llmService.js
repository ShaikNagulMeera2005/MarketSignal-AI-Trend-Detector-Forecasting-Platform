const { GoogleGenerativeAI } = require('@google/generative-ai');
const axios = require('axios');

const STOPWORDS = new Set([
  'the', 'and', 'for', 'are', 'but', 'not', 'you', 'all', 'can', 'her', 'was', 'one', 'our', 'out',
  'with', 'that', 'this', 'from', 'they', 'have', 'has', 'had', 'what', 'when', 'where', 'which',
  'will', 'more', 'about', 'into', 'than', 'then', 'them', 'some', 'such', 'only', 'over', 'also',
  'most', 'new', 'how', 'why', 'who', 'its', 'their', 'been', 'being', 'were', 'could', 'would',
  'should', 'after', 'before', 'between', 'under', 'above', 'through', 'during', 'while', 'using',
  'used', 'uses', 'make', 'made', 'making', 'says', 'said', 'just', 'like', 'even', 'back', 'well',
  'here', 'there', 'much', 'many', 'very', 'each', 'other', 'both', 'because', 'these', 'those',
  'news', 'live', 'points', 'comments', 'date', 'url', 'source', 'published', 'https', 'http',
  'www', 'com', 'org', 'net', 'html', 'post', 'posts', 'article', 'read', 'today', 'week', 'year',
  'first', 'last', 'next', 'show', 'hn', 'github', 'stars', 'forks', 'language', 'updated', 'repo',
  'google', 'techcrunch', 'hacker', 'venturebeat', 'discussion', 'discussions', 'read', 'more',
  'view', 'click', 'watch', 'listen', 'full', 'story', 'guide', 'blog', 'forbes', 'bloomberg',
  'reuters', 'wired', 'verge', 'cnbc', 'ycombinator', 'anthropic', 'openai', 'show', 'ask', 'tell'
]);

const NOISE_PHRASES = new Set([
  'show hn', 'ask hn', 'tell hn', 'launch hn', 'read more', 'learn more', 'view all',
  'venturebeat', 'techcrunch', 'hacker news', 'google news', 'github', 'read', 'more'
]);

const POSITIVE_WORDS = new Set([
  'launch', 'launches', 'launched', 'breakthrough', 'surge', 'surging', 'growth', 'growing',
  'fast', 'faster', 'accelerate', 'accelerating', 'adoption', 'open-source', 'release', 'released',
  'upgrade', 'improve', 'improved', 'innovative', 'innovation', 'win', 'wins', 'leading', 'record',
  'boost', 'efficient', 'efficiency', 'scalable', 'autonomous', 'powerful', 'realtime', 'real-time',
  'milestone', 'funding', 'raised', 'partnership', 'expand', 'expanding', 'new', 'support'
]);

const NEGATIVE_WORDS = new Set([
  'decline', 'declining', 'fading', 'drop', 'dropped', 'crash', 'crashed', 'breach', 'vulnerability',
  'risk', 'risks', 'layoff', 'layoffs', 'lawsuit', 'ban', 'banned', 'slowdown', 'halt', 'halted',
  'deprecated', 'shutdown', 'shutting', 'failure', 'failed', 'outage', 'fine', 'fined', 'concern',
  'warning', 'threat', 'delay', 'delayed', 'cut', 'cuts', 'loss', 'losses'
]);

const CATEGORY_RULES = [
  { category: 'AI & Enterprise Automation', terms: ['agent', 'agentic', 'llm', 'ai', 'model', 'gpt', 'claude', 'gemini', 'openai', 'anthropic', 'reasoning', 'automation', 'copilot', 'inference'] },
  { category: 'Developer Tools', terms: ['github', 'open-source', 'sdk', 'api', 'cli', 'code', 'developer', 'framework', 'compiler', 'typescript', 'python', 'rust', 'mcp'] },
  { category: 'Data & Cloud Infrastructure', terms: ['database', 'vector', 'rag', 'cloud', 'kubernetes', 'gpu', 'chip', 'nvidia', 'server', 'compute', 'datacenter', 'storage'] },
  { category: 'E-Commerce & Retail', terms: ['commerce', 'shopping', 'retail', 'checkout', 'merchant', 'consumer', 'marketplace', 'shopify', 'amazon'] },
  { category: 'Robotics & Hardware', terms: ['robot', 'robotics', 'humanoid', 'hardware', 'sensor', 'drone', 'device', 'wearable', 'edge', 'chip'] },
  { category: 'FinTech & Enterprise', terms: ['fintech', 'payment', 'bank', 'crypto', 'finance', 'enterprise', 'saas', 'revenue', 'funding', 'startup'] },
  { category: 'Cybersecurity & Trust', terms: ['security', 'cyber', 'privacy', 'encryption', 'auth', 'compliance', 'safety', 'vulnerability', 'provenance'] },
  { category: 'HealthTech & BioAI', terms: ['health', 'medical', 'biotech', 'clinical', 'protein', 'genomics', 'hospital', 'pharma'] }
];

class LLMService {
  constructor() {
    this._syncClients();
  }

  _syncClients() {
    this.geminiApiKey = process.env.GEMINI_API_KEY || '';
    this.openaiApiKey = process.env.OPENAI_API_KEY || '';
    this.preferredProvider = process.env.PREFERRED_LLM_PROVIDER || 'auto';
    this.geminiModel = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
    this.openaiModel = process.env.OPENAI_MODEL || 'gpt-4o-mini';

    this.geminiClient = null;
    if (this.geminiApiKey && this.geminiApiKey.trim().length > 10) {
      try {
        this.geminiClient = new GoogleGenerativeAI(this.geminiApiKey.trim());
      } catch (err) {
        console.warn('[LLMService] Failed to initialize Gemini client:', err.message);
      }
    }
  }

  refreshConfig() {
    this._syncClients();
  }

  hasGemini() {
    this._syncClients();
    return Boolean(this.geminiClient);
  }

  hasOpenAI() {
    this._syncClients();
    return Boolean(this.openaiApiKey && this.openaiApiKey.trim().length > 10);
  }

  isConfigured() {
    return this.hasGemini() || this.hasOpenAI();
  }

  getStatus() {
    this._syncClients();
    const geminiReady = this.hasGemini();
    const openaiReady = this.hasOpenAI();
    let provider = 'Statistical NLP & Live Semantic Engine';
    let model = 'live-tfidf-ngram-analyzer';

    if ((this.preferredProvider === 'openai' && openaiReady) || (!geminiReady && openaiReady)) {
      provider = `OpenAI (${this.openaiModel})`;
      model = this.openaiModel;
    } else if (geminiReady) {
      provider = `Google Gemini (${this.geminiModel})`;
      model = this.geminiModel;
    }

    return {
      configured: geminiReady || openaiReady,
      preferredProvider: this.preferredProvider,
      geminiConfigured: geminiReady,
      openaiConfigured: openaiReady,
      geminiModel: this.geminiModel,
      openaiModel: this.openaiModel,
      provider,
      model,
      fallbackActive: !(geminiReady || openaiReady),
      notes: (geminiReady || openaiReady)
        ? `Live LLM active via ${provider}.`
        : 'Operating with live statistical NLP extraction, entity recognition, sentiment lexicon, and real text diffing (add Gemini or OpenAI key to enable generative synthesis).'
    };
  }

  _cleanAndParseJSON(rawText) {
    try {
      const cleaned = String(rawText || '')
        .replace(/```json/gi, '')
        .replace(/```/g, '')
        .trim();
      return JSON.parse(cleaned);
    } catch (e) {
      const match = String(rawText || '').match(/\{[\s\S]*\}|\[[\s\S]*\]/);
      if (match) {
        return JSON.parse(match[0]);
      }
      throw new Error(`Failed to parse LLM JSON output: ${e.message}`);
    }
  }

  async _callGemini(prompt, { systemPrompt = '', temperature = 0.3 } = {}) {
    if (!this.geminiClient) throw new Error('Gemini not configured');
    const fullPrompt = systemPrompt ? `${systemPrompt}\n\n${prompt}` : prompt;
    const candidateModels = [
      this.geminiModel,
      'gemini-3.5-flash-lite',
      'gemini-3-flash-preview',
      'gemini-3.1-flash-lite-preview',
      'gemini-flash-latest'
    ].filter((v, i, a) => v && a.indexOf(v) === i);

    let lastErr;
    for (const modelName of candidateModels) {
      try {
        const model = this.geminiClient.getGenerativeModel({
          model: modelName,
          generationConfig: { temperature }
        });
        const result = await model.generateContent(fullPrompt);
        return result.response.text();
      } catch (err) {
        lastErr = err;
      }
    }
    throw lastErr || new Error('Gemini request failed');
  }

  async _callOpenAI(messages, { temperature = 0.3, maxTokens = 2200, jsonMode = false } = {}) {
    if (!this.openaiApiKey || this.openaiApiKey.trim().length <= 10) {
      throw new Error('OpenAI not configured');
    }

    const payload = {
      model: this.openaiModel || 'gpt-4o-mini',
      messages,
      temperature,
      max_tokens: maxTokens
    };
    if (jsonMode) {
      payload.response_format = { type: 'json_object' };
    }

    const response = await axios.post('https://api.openai.com/v1/chat/completions', payload, {
      headers: {
        Authorization: `Bearer ${this.openaiApiKey.trim()}`,
        'Content-Type': 'application/json'
      },
      timeout: 35000
    });

    return response.data?.choices?.[0]?.message?.content || '';
  }

  /**
   * Unified text/JSON generation across OpenAI & Gemini
   */
  async generateText(prompt, { systemPrompt = 'You are MarketSignal AI, a real-time market intelligence analyst.', temperature = 0.3, jsonMode = false } = {}) {
    this._syncClients();
    const order = this.preferredProvider === 'openai'
      ? ['openai', 'gemini']
      : this.preferredProvider === 'gemini'
        ? ['gemini', 'openai']
        : ['gemini', 'openai'];

    for (const provider of order) {
      if (provider === 'gemini' && this.hasGemini()) {
        try {
          return await this._callGemini(prompt, { systemPrompt, temperature });
        } catch (err) {
          console.warn(`[LLMService] Gemini failed (${err.message})`);
        }
      }
      if (provider === 'openai' && this.hasOpenAI()) {
        try {
          const messages = [
            ...(systemPrompt ? [{ role: 'system', content: systemPrompt }] : []),
            { role: 'user', content: prompt }
          ];
          return await this._callOpenAI(messages, { temperature, jsonMode });
        } catch (err) {
          console.warn(`[LLMService] OpenAI failed (${err.message})`);
        }
      }
    }
    return null;
  }

  /**
   * Multi-turn chat completion for Agent ReAct loop & RAG Chat
   */
  async chatCompletion(messages, { temperature = 0.3, jsonMode = false } = {}) {
    this._syncClients();
    const order = this.preferredProvider === 'openai' ? ['openai', 'gemini'] : ['gemini', 'openai'];

    for (const provider of order) {
      if (provider === 'openai' && this.hasOpenAI()) {
        try {
          return await this._callOpenAI(messages, { temperature, jsonMode });
        } catch (err) {
          console.warn(`[LLMService.chatCompletion] OpenAI failed (${err.message})`);
        }
      }
      if (provider === 'gemini' && this.hasGemini()) {
        try {
          const systemMsg = messages.find(m => m.role === 'system')?.content || '';
          const convo = messages
            .filter(m => m.role !== 'system')
            .map(m => `${m.role.toUpperCase()}: ${m.content}`)
            .join('\n\n');
          return await this._callGemini(convo, { systemPrompt: systemMsg, temperature });
        } catch (err) {
          console.warn(`[LLMService.chatCompletion] Gemini failed (${err.message})`);
        }
      }
    }
    return null;
  }

  /**
   * Step 5: Extract real signals, topics, keywords, and entities from live scraped documents
   */
  async extractSignalsAndTopics(scrapedItems, keywordTarget = '') {
    console.log(`[LLMService] Extracting live signals for "${keywordTarget || 'Market Intelligence'}" across ${scrapedItems.length} sources.`);

    // Flatten live articles first so even statistical NLP works on real individual stories
    const allArticles = this._flattenArticles(scrapedItems);

    if (this.isConfigured() && allArticles.length > 0) {
      const prompt = `
Analyze the following REAL-TIME extracted articles and web content.
Search Focus: "${keywordTarget || 'Emerging Tech & Market Trends'}"

Real Articles (${allArticles.length} items):
${allArticles.slice(0, 24).map((a, idx) => `[${idx + 1}] Title: ${a.title}\nSource: ${a.sourceName} | Date: ${a.publishedAt}\nURL: ${a.url}\nExcerpt: ${(a.content || '').slice(0, 350)}`).join('\n\n')}

Rules:
- ONLY extract signals and topics genuinely supported by the articles above. Never invent facts or URLs.
- Use the exact URL and publishedAt from the articles above.
Return ONLY valid JSON:
{
  "signals": [
    {
      "title": "Exact or concise headline from the article",
      "content": "2-sentence factual summary of the article's market signal",
      "sourceUrl": "exact URL from article",
      "sourceName": "source name",
      "publishedAt": "ISO timestamp from article",
      "category": "Category name",
      "keywords": ["kw1", "kw2", "kw3"],
      "entities": ["Entity1", "Entity2"],
      "sentiment": "positive" | "neutral" | "negative",
      "confidence": 85
    }
  ],
  "candidateTopics": [
    {
      "name": "Specific Emerging Topic Name",
      "category": "Category",
      "description": "Factual 2-sentence description grounded in the articles",
      "estimatedMentions": 5,
      "sourceUrls": ["url1", "url2"]
    }
  ]
}
      `;

      const text = await this.generateText(prompt, {
        systemPrompt: 'You are a senior real-time Market Intelligence AI Analyst. Respond strictly in JSON.',
        jsonMode: true
      });

      if (text) {
        try {
          const parsed = this._cleanAndParseJSON(text);
          if (Array.isArray(parsed.signals) && parsed.signals.length > 0) {
            return parsed;
          }
        } catch (err) {
          console.warn('[LLMService] Failed parsing LLM signal extraction JSON, using statistical NLP:', err.message);
        }
      }
    }

    return this._statisticalExtractSignals(scrapedItems, allArticles, keywordTarget);
  }

  /**
   * Step 8: Deep trend analysis grounded strictly in real retrieved articles & Memento baseline
   */
  async synthesizeTrendAnalysis(topicCandidate, mementoEvaluation, relatedSignals) {
    if (this.isConfigured()) {
      const prompt = `
Synthesize a market trend profile strictly from these REAL observed signals and Memento historical metrics.

Topic Name: "${topicCandidate.name}"
Category: "${topicCandidate.category}"
Memento Status: ${mementoEvaluation.status}
Historical Comparison: "${mementoEvaluation.historicalComparison}"
Mentions: ${mementoEvaluation.currentMentions} (Previous: ${mementoEvaluation.previousMentions ?? 'None'})
Observed Signals:
${relatedSignals.slice(0, 8).map(s => `- ${s.title}: ${s.content} (URL: ${s.sourceUrl}, Date: ${s.publishedAt || s.detectedAt || new Date().toISOString()})`).join('\n')}

Return JSON only:
{
  "name": "${topicCandidate.name}",
  "category": "${topicCandidate.category}",
  "description": "Clear 2-sentence explanation grounded in the signals",
  "aiSummary": "Executive intelligence summary referencing real momentum and signals",
  "whyEmerging": "Catalysts evident from the collected articles",
  "consumerInterest": "Observed developer/user/market demand signals",
  "competitorActivity": "Companies/projects named in the signals",
  "supportingEvidence": [
    { "quote": "Factual finding from the articles", "sourceUrl": "exact URL from signal", "date": "ISO date" }
  ],
  "businessOpportunities": ["Opportunity 1", "Opportunity 2"],
  "potentialRisks": ["Risk 1", "Risk 2"],
  "trendScore": 78,
  "confidenceScore": 86
}
      `;

      const text = await this.generateText(prompt, {
        systemPrompt: 'You are MarketSignal AI Chief Analyst. Output valid JSON only, strictly citing provided URLs.',
        jsonMode: true
      });
      if (text) {
        try {
          const parsed = this._cleanAndParseJSON(text);
          return {
            ...parsed,
            trendStatus: mementoEvaluation.status,
            historicalComparison: mementoEvaluation.historicalComparison,
            growthRate: mementoEvaluation.growthRate || 0,
            signalCount: mementoEvaluation.currentMentions
          };
        } catch (err) {
          console.warn('[LLMService] Failed parsing LLM trend synthesis JSON:', err.message);
        }
      }
    }

    return this._statisticalSynthesizeTrend(topicCandidate, mementoEvaluation, relatedSignals);
  }

  /**
   * Computes real line/sentence diff between previous page text and current page text
   */
  computePageDiff(previousText = '', currentText = '') {
    const normalizeLines = (txt) => String(txt || '')
      .split(/\r?\n/)
      .map(l => l.replace(/^[#>*\-\s]+/, '').trim())
      .filter(l => l.length > 20);

    const prevLines = new Set(normalizeLines(previousText));
    const currLines = normalizeLines(currentText);
    const currSet = new Set(currLines);

    const added = currLines.filter(l => !prevLines.has(l)).slice(0, 12);
    const removed = Array.from(prevLines).filter(l => !currSet.has(l)).slice(0, 8);

    return {
      hasPreviousSnapshot: prevLines.size > 0,
      addedCount: added.length,
      removedCount: removed.length,
      added,
      removed
    };
  }

  /**
   * Competitor Intelligence real diff + news analysis
   */
  async analyzeCompetitorChanges(competitorName, currentScrape, previousSummary, diffResult = null, newsArticles = []) {
    const diffContext = diffResult?.hasPreviousSnapshot
      ? `Detected Webpage Changes:\nAdded lines (${diffResult.addedCount}):\n${diffResult.added.slice(0, 8).map(l => `+ ${l}`).join('\n')}\nRemoved lines (${diffResult.removedCount}):\n${diffResult.removed.slice(0, 5).map(l => `- ${l}`).join('\n')}`
      : 'No prior webpage text snapshot on file; establishing initial live baseline.';

    const newsContext = newsArticles.length > 0
      ? `Recent Live News/HN Coverage:\n${newsArticles.slice(0, 8).map(a => `- [${a.publishedAt}] ${a.title} (${a.url}): ${a.content}`).join('\n')}`
      : '';

    if (this.isConfigured()) {
      const prompt = `
Analyze real-time competitor intelligence for "${competitorName}".
Previous Summary: "${previousSummary || 'None'}"
${diffContext}
${newsContext}
Current Webpage Excerpt (${currentScrape.url}):
${(currentScrape.content || '').slice(0, 2200)}

Return JSON:
{
  "summary": "1-2 sentence factual overview of what was observed or changed",
  "activities": [
    {
      "type": "launch" | "update" | "announcement" | "campaign" | "feature" | "repositioning",
      "title": "Factual headline from diff or live news",
      "description": "Specific details observed",
      "impactLevel": "high" | "medium" | "low",
      "sourceUrl": "exact source URL"
    }
  ]
}
      `;
      const text = await this.generateText(prompt, {
        systemPrompt: 'Analyze competitor changes strictly from observed diffs and live news. Output JSON only.',
        jsonMode: true
      });
      if (text) {
        try {
          return this._cleanAndParseJSON(text);
        } catch (err) {
          console.warn('[LLMService] Competitor JSON parse error:', err.message);
        }
      }
    }

    return this._statisticalCompetitorAnalysis(competitorName, currentScrape, diffResult, newsArticles);
  }

  /**
   * Generates an Executive Market Report strictly from live DB data
   */
  async generateMarketReport({ trends, signals, sources, competitors }) {
    const todayStr = new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
    if (this.isConfigured()) {
      const prompt = `
Generate an Executive Market Intelligence Report dated ${todayStr} using ONLY these live database records:
- Active Monitored Sources: ${sources.length}
- Collected Live Signals: ${signals.length}
- Tracked Trends (${trends.length}):
${trends.slice(0, 12).map(t => `- ${t.name} [${t.trendStatus}, Score: ${t.trendScore}, Mentions: ${t.signalCount}]: ${t.aiSummary || t.description}`).join('\n')}
- Recent Signals Sample:
${signals.slice(0, 10).map(s => `- ${s.title} (${s.sourceName}, ${s.sourceUrl})`).join('\n')}
- Competitors (${competitors.length}):
${competitors.map(c => `- ${c.name}: ${c.lastActivitySummary || 'Active monitoring'}`).join('\n')}

Return JSON:
{
  "title": "MarketSignal AI Executive Intelligence Brief (${todayStr})",
  "reportType": "comprehensive",
  "executiveSummary": "Concise executive summary grounded in the live counts and top topics.",
  "topEmergingTrends": [{ "name": "Trend name", "status": "Status", "insight": "Grounded insight" }],
  "fastGrowingTopics": [{ "topic": "Topic", "growthRate": "+X%", "drivers": "Drivers" }],
  "consumerInterestPatterns": ["Pattern 1", "Pattern 2"],
  "competitorActivitySummaries": ["Competitor summary 1"],
  "strategicOpportunities": ["Opportunity 1", "Opportunity 2"],
  "potentialMarketRisks": ["Risk 1", "Risk 2"],
  "conclusion": "Strategic conclusion."
}
      `;
      const text = await this.generateText(prompt, {
        systemPrompt: 'Generate factual executive briefings strictly from provided data. JSON only.',
        jsonMode: true
      });
      if (text) {
        try {
          return this._cleanAndParseJSON(text);
        } catch (err) {
          console.warn('[LLMService] Report JSON parse error:', err.message);
        }
      }
    }

    return this._statisticalGenerateReport({ trends, signals, sources, competitors }, todayStr);
  }

  // =========================================================================
  // REAL STATISTICAL NLP & DIFF ENGINE (NO FAKE HARDCODED CATALOG)
  // =========================================================================

  _flattenArticles(scrapedItems) {
    const articles = [];
    const seen = new Set();

    for (const item of scrapedItems || []) {
      if (!item || item.success === false) continue;
      if (Array.isArray(item.articles) && item.articles.length > 0) {
        for (const a of item.articles) {
          const key = `${a.title || ''}|${a.url || ''}`.toLowerCase();
          if (a.title && !seen.has(key)) {
            seen.add(key);
            articles.push({
              title: a.title,
              url: a.url || item.url,
              content: a.content || a.title,
              publishedAt: a.publishedAt || new Date().toISOString(),
              sourceName: a.sourceName || item.title || (item.url || '').replace(/https?:\/\//i, '').split('/')[0],
              metrics: a.metrics || {},
              ingestionMethod: item.source || 'live_crawl'
            });
          }
        }
      } else if (item.content && item.content.length > 40) {
        const domain = (item.url || 'web').replace(/https?:\/\//i, '').split('/')[0];
        articles.push({
          title: item.title || domain,
          url: item.url,
          content: item.content.slice(0, 600),
          publishedAt: item.metadata?.fetchedAt || new Date().toISOString(),
          sourceName: domain,
          metrics: {},
          ingestionMethod: item.source || 'live_crawl'
        });
      }
    }
    return articles;
  }

  _scoreSentiment(text) {
    const words = String(text || '').toLowerCase().match(/[a-z-]+/g) || [];
    let score = 0;
    for (const w of words) {
      if (POSITIVE_WORDS.has(w)) score += 1;
      if (NEGATIVE_WORDS.has(w)) score -= 1;
    }
    if (score >= 1) return 'positive';
    if (score <= -1) return 'negative';
    return 'neutral';
  }

  _inferCategory(text) {
    const lower = String(text || '').toLowerCase();
    let bestCat = 'Technology & Innovation';
    let bestHits = 0;
    for (const rule of CATEGORY_RULES) {
      const hits = rule.terms.reduce((acc, term) => acc + (lower.includes(term) ? 1 : 0), 0);
      if (hits > bestHits) {
        bestHits = hits;
        bestCat = rule.category;
      }
    }
    return bestCat;
  }

  _extractEntities(text) {
    const matches = String(text || '').match(/\b([A-Z][a-zA-Z0-9.+-]{1,}(?:\s+[A-Z][a-zA-Z0-9.+-]{1,}){0,2})\b/g) || [];
    const ignore = new Set(['The', 'This', 'That', 'How', 'Why', 'What', 'When', 'Where', 'New', 'Top', 'Best', 'Show', 'Ask', 'Live', 'Today', 'Read', 'Read More', 'Learn More', 'Show HN', 'Ask HN', 'Tell HN', 'TechCrunch', 'VentureBeat', 'Hacker News', 'Google News', 'GitHub', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday', 'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']);
    const counts = new Map();
    for (const m of matches) {
      const clean = m.trim();
      if (clean.length < 2 || ignore.has(clean) || NOISE_PHRASES.has(clean.toLowerCase())) continue;
      counts.set(clean, (counts.get(clean) || 0) + 1);
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([name]) => name);
  }

  _extractKeywords(text, limit = 5) {
    const tokens = String(text || '')
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, ' ')
      .split(/\s+/)
      .filter(w => w.length > 2 && !STOPWORDS.has(w) && !/^\d+$/.test(w));

    const freq = new Map();
    for (let i = 0; i < tokens.length; i++) {
      freq.set(tokens[i], (freq.get(tokens[i]) || 0) + 1);
      if (i + 1 < tokens.length) {
        const bigram = `${tokens[i]} ${tokens[i + 1]}`;
        freq.set(bigram, (freq.get(bigram) || 0) + 1.5);
      }
    }

    return Array.from(freq.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([k]) => k);
  }

  _toTitleCase(str) {
    return String(str || '')
      .split(/\s+/)
      .map(w => w.length <= 3 && /^(ai|ml|llm|rag|api|sdk|mcp|gpu|slm|iot|vla|ev)$/i.test(w)
        ? w.toUpperCase()
        : w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');
  }

  _statisticalExtractSignals(scrapedItems, allArticles, keywordTarget) {
    const signals = [];

    for (const article of allArticles.slice(0, 40)) {
      const combined = `${article.title}. ${article.content}`;
      const keywords = this._extractKeywords(combined, 5);
      const entities = this._extractEntities(combined);
      const sentiment = this._scoreSentiment(combined);
      const category = this._inferCategory(combined);
      const engagementBonus = Math.min(12, Math.floor(((article.metrics?.points || 0) + (article.metrics?.stars || 0) / 100) / 15));

      signals.push({
        title: article.title,
        content: article.content.length > 25 ? article.content.slice(0, 360) : article.title,
        sourceUrl: article.url,
        sourceName: article.sourceName,
        publishedAt: article.publishedAt,
        category,
        keywords,
        entities,
        sentiment,
        confidence: Math.min(96, 76 + engagementBonus),
        ingestionMethod: article.ingestionMethod || 'live_crawl'
      });
    }

    // Cluster real signals by recurring bigrams/entities or target keyword
    const phraseBuckets = new Map();
    for (const sig of signals) {
      const titlePhrases = this._extractKeywords(sig.title, 4);
      const candidates = [...titlePhrases, ...sig.entities.map(e => e.toLowerCase())];
      const uniqueTerms = [...new Set(candidates)].filter(t => t.length >= 4 && !NOISE_PHRASES.has(t));

      for (const term of uniqueTerms) {
        if (!phraseBuckets.has(term)) phraseBuckets.set(term, []);
        phraseBuckets.get(term).push(sig);
      }
    }

    // Pick strongest multi-signal topic clusters (prioritizing multi-word phrases and multi-source terms)
    const rankedClusters = Array.from(phraseBuckets.entries())
      .map(([term, matchedSignals]) => {
        const uniqueSources = new Set(matchedSignals.map(s => s.sourceName));
        const wordBonus = term.includes(' ') ? 2.2 : 1.0;
        const score = matchedSignals.length * wordBonus + uniqueSources.size * 1.5;
        return { term, matchedSignals, uniqueSources, score };
      })
      .filter(c => c.matchedSignals.length >= 2 || (signals.length <= 3 && c.matchedSignals.length >= 1))
      .sort((a, b) => b.score - a.score);

    const candidateTopics = [];
    const usedTitles = new Set();

    // Always include primary keyword target cluster if signals match or exist
    if (keywordTarget && keywordTarget.trim() && signals.length > 0) {
      const kwTokens = keywordTarget.toLowerCase().split(/\s+/).filter(w => w.length > 2 && !STOPWORDS.has(w));
      const matching = signals.filter(s => {
        const hay = `${s.title} ${s.content}`.toLowerCase();
        return kwTokens.some(t => hay.includes(t));
      });
      const clusterSigs = matching.length > 0 ? matching : signals.slice(0, 6);
      const topTitles = clusterSigs.slice(0, 2).map(s => s.title).join('; ');
      candidateTopics.push({
        name: this._toTitleCase(keywordTarget.trim()),
        category: this._inferCategory(clusterSigs.map(s => s.title).join(' ')),
        description: `Live market tracking across ${clusterSigs.length} recent signals including: ${topTitles.slice(0, 200)}`,
        estimatedMentions: clusterSigs.length,
        sourceUrls: [...new Set(clusterSigs.map(s => s.sourceUrl))].slice(0, 6)
      });
      usedTitles.add(this._toTitleCase(keywordTarget.trim()).toLowerCase());
    }

    for (const cluster of rankedClusters) {
      if (candidateTopics.length >= 6) break;
      const topicName = this._toTitleCase(cluster.term);
      if (usedTitles.has(topicName.toLowerCase())) continue;
      // Avoid near-duplicate single-word subsets of already added topics
      if (Array.from(usedTitles).some(u => u.includes(topicName.toLowerCase()) || topicName.toLowerCase().includes(u))) continue;

      usedTitles.add(topicName.toLowerCase());
      const topTitles = cluster.matchedSignals.slice(0, 2).map(s => s.title).join(' | ');
      const topCategory = this._inferCategory(cluster.matchedSignals.map(s => s.title).join(' '));

      candidateTopics.push({
        name: topicName,
        category: topCategory,
        description: `Detected across ${cluster.uniqueSources.size} live source(s) (${cluster.matchedSignals.length} mentions): ${topTitles.slice(0, 220)}`,
        estimatedMentions: cluster.matchedSignals.length,
        sourceUrls: [...new Set(cluster.matchedSignals.map(s => s.sourceUrl))].slice(0, 6)
      });
    }

    return { signals, candidateTopics };
  }

  _statisticalSynthesizeTrend(topicCandidate, mementoEvaluation, relatedSignals) {
    const sigList = relatedSignals || [];
    const posCount = sigList.filter(s => s.sentiment === 'positive').length;
    const negCount = sigList.filter(s => s.sentiment === 'negative').length;
    const uniqueSources = [...new Set(sigList.map(s => s.sourceName).filter(Boolean))];
    const uniqueEntities = [...new Set(sigList.flatMap(s => s.entities || []))].slice(0, 6);

    const status = mementoEvaluation.status;
    const baseScore = status === 'STRENGTHENING' ? 78 : status === 'NEW' ? 68 : status === 'STABLE' ? 62 : status === 'DECLINING' ? 44 : 28;
    const signalBoost = Math.min(18, sigList.length * 2 + uniqueSources.length * 2);
    const sentimentAdjust = posCount > negCount ? 4 : negCount > posCount ? -5 : 0;
    const trendScore = Math.max(15, Math.min(98, baseScore + signalBoost + sentimentAdjust));

    const evidence = sigList.slice(0, 4).map(s => ({
      quote: `${s.title}${s.content && s.content !== s.title ? ` — ${s.content.slice(0, 140)}` : ''}`,
      sourceUrl: s.sourceUrl,
      date: s.publishedAt || s.detectedAt || new Date().toISOString()
    }));

    return {
      name: topicCandidate.name,
      category: topicCandidate.category || 'Technology & Innovation',
      description: topicCandidate.description,
      aiSummary: `Live tracking across ${uniqueSources.length || 1} source(s) detected ${mementoEvaluation.currentMentions} signal(s) for ${topicCandidate.name} (${status}). ${mementoEvaluation.historicalComparison}`,
      whyEmerging: sigList.length > 0
        ? `Driven by recent live coverage (${sigList.slice(0, 2).map(s => `"${s.title}"`).join(', ')}) across ${uniqueSources.join(', ') || 'monitored channels'}.`
        : 'Newly tracked topic baseline established from live web feeds.',
      consumerInterest: `Sentiment across ${sigList.length} live signal(s): ${posCount} positive, ${negCount} negative, ${sigList.length - posCount - negCount} neutral.`,
      competitorActivity: uniqueEntities.length > 0
        ? `Key organizations & projects appearing in live coverage: ${uniqueEntities.join(', ')}.`
        : 'Active coverage observed across monitored industry publications and developer forums.',
      supportingEvidence: evidence,
      businessOpportunities: [
        `Track real-time adoption of ${topicCandidate.name} across ${uniqueSources.slice(0, 3).join(', ') || 'live feeds'}.`,
        uniqueEntities.length > 0
          ? `Evaluate integration or competitive positioning relative to ${uniqueEntities.slice(0, 3).join(', ')}.`
          : `Identify underserved workflow gaps highlighted in recent community discussions.`
      ],
      potentialRisks: [
        negCount > 0
          ? `${negCount} negative/cautionary signal(s) flagged in recent coverage requiring closer verification.`
          : `Fast-moving market cycle; sustain Memento snapshots to validate whether velocity holds beyond initial news spike.`,
        `Monitor competing announcements from major ecosystem players.`
      ],
      trendScore,
      confidenceScore: mementoEvaluation.confidenceScore || Math.min(94, 70 + sigList.length * 3),
      trendStatus: status,
      historicalComparison: mementoEvaluation.historicalComparison,
      growthRate: mementoEvaluation.growthRate || 0,
      signalCount: mementoEvaluation.currentMentions
    };
  }

  _statisticalCompetitorAnalysis(competitorName, currentScrape, diffResult, newsArticles = []) {
    const activities = [];

    // 1. Real detected webpage diffs
    if (diffResult?.hasPreviousSnapshot && diffResult.added.length > 0) {
      diffResult.added.slice(0, 3).forEach(line => {
        const lower = line.toLowerCase();
        const type = /launch|introduc|announc|new\s/.test(lower) ? 'launch'
          : /pric|plan|tier|enterprise/.test(lower) ? 'repositioning'
            : /feature|api|sdk|model|update/.test(lower) ? 'feature' : 'update';
        activities.push({
          type,
          title: line.slice(0, 120),
          description: `New webpage content detected via live snapshot diff on ${currentScrape.url}.`,
          impactLevel: type === 'launch' ? 'high' : 'medium',
          sourceUrl: currentScrape.url
        });
      });
    }

    // 2. Real live news / HN articles about this competitor
    newsArticles.slice(0, 4).forEach(article => {
      const lower = `${article.title} ${article.content}`.toLowerCase();
      const type = /launch|releas|unveil|introduc/.test(lower) ? 'launch'
        : /updat|v2|version|upgrade/.test(lower) ? 'update'
          : /feature|api|support/.test(lower) ? 'feature' : 'announcement';
      activities.push({
        type,
        title: article.title,
        description: `${article.sourceName} (${new Date(article.publishedAt).toLocaleDateString()}): ${article.content.slice(0, 180)}`,
        impactLevel: /launch|major|billion|open|release/.test(lower) ? 'high' : 'medium',
        sourceUrl: article.url
      });
    });

    // 3. Real headline extraction from current scrape if baseline scan
    if (activities.length === 0 && Array.isArray(currentScrape.articles)) {
      currentScrape.articles.slice(0, 3).forEach(a => {
        activities.push({
          type: 'announcement',
          title: a.title,
          description: a.content.slice(0, 180),
          impactLevel: 'medium',
          sourceUrl: a.url || currentScrape.url
        });
      });
    }

    const summary = diffResult?.hasPreviousSnapshot
      ? `Live scan of ${competitorName} detected ${diffResult.addedCount} webpage addition(s), ${diffResult.removedCount} removal(s), and ${newsArticles.length} recent news item(s).`
      : `Baseline snapshot captured for ${competitorName} with ${activities.length} live page/news item(s) indexed as of ${new Date().toLocaleDateString()}.`;

    return { summary, activities };
  }

  _statisticalGenerateReport({ trends, signals, sources, competitors }, todayStr) {
    const emerging = trends.filter(t => t.trendStatus === 'NEW' || t.trendStatus === 'STRENGTHENING');
    const declining = trends.filter(t => t.trendStatus === 'DECLINING' || t.trendStatus === 'FADING');
    const posSignals = signals.filter(s => s.sentiment === 'positive').length;
    const negSignals = signals.filter(s => s.sentiment === 'negative').length;

    return {
      title: `MarketSignal AI – Live Executive Intelligence Brief (${todayStr})`,
      reportType: 'comprehensive',
      executiveSummary: `Synthesized in real time on ${todayStr} from ${signals.length} live signals across ${sources.length} active sources and ${competitors.length} monitored competitors. Currently tracking ${trends.length} market vectors: ${emerging.length} emerging/strengthening and ${declining.length} declining/fading. Signal sentiment balance: ${posSignals} positive vs. ${negSignals} negative.`,
      topEmergingTrends: emerging.slice(0, 5).map(t => ({
        name: t.name,
        status: t.trendStatus,
        insight: t.aiSummary || t.description
      })),
      fastGrowingTopics: emerging.slice(0, 4).map(t => ({
        topic: t.name,
        growthRate: t.growthRate ? `${t.growthRate > 0 ? '+' : ''}${t.growthRate}%` : `Score ${t.trendScore}/100`,
        drivers: t.whyEmerging || t.description
      })),
      consumerInterestPatterns: trends
        .map(t => t.consumerInterest)
        .filter(Boolean)
        .slice(0, 4),
      competitorActivitySummaries: competitors.map(c =>
        `${c.name}: ${c.lastActivitySummary || 'Active live monitoring enabled.'}`
      ),
      strategicOpportunities: trends.flatMap(t => t.businessOpportunities || []).slice(0, 5),
      potentialMarketRisks: trends.flatMap(t => t.potentialRisks || []).slice(0, 4),
      conclusion: emerging.length > 0
        ? `Prioritize execution around top momentum vectors (${emerging.slice(0, 2).map(t => t.name).join(', ')}) while continuing automated Memento tracking.`
        : 'Continue automated live scans across active sources to accumulate multi-cycle Memento trajectory baselines.'
    };
  }
}

module.exports = new LLMService();
