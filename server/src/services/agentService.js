const { EventEmitter } = require('events');
const firecrawlService = require('./firecrawlService');
const llmService = require('./llmService');
const mementoService = require('./mementoService');
const trendPipeline = require('./trendPipeline');
const alertService = require('./alertService');
const {
  AgentSession,
  Trend,
  Signal,
  Competitor,
  Source,
  Report,
  AlertRule
} = require('../models/repository');

const agentEmitter = new EventEmitter();
agentEmitter.setMaxListeners(100);

const TOOL_DESCRIPTIONS = `
Available real-time tools:
1. search_live_news: { "query": "search query", "limit": 8 } -> Searches Google News RSS + Hacker News Algolia live APIs in real time.
2. search_github_trends: { "query": "topic", "limit": 6 } -> Searches GitHub live repositories sorted by recent updates & stars.
3. scrape_url: { "url": "https://...", "keyword": "optional focus" } -> Scrapes & parses a live webpage or RSS feed.
4. query_stored_trends: { "query": "optional keyword", "status": "ALL|NEW|STRENGTHENING|STABLE|DECLINING|FADING" } -> Queries stored Trends & recent Signals in the database.
5. inspect_memento: { "topic": "topic name" } -> Reads Memento historical timeline & calculates 7d/14d/30d momentum forecast.
6. run_discovery_scan: { "keyword": "topic", "urls": ["optional urls"] } -> Executes the full 10-step live trend discovery pipeline and saves new trends/signals to DB.
7. scan_competitor: { "name": "Competitor Name", "websiteUrl": "https://... (if new)" } -> Scans/adds competitor website & product pages, diffs changes, checks live news, and saves updates.
8. create_alert_rule: { "name": "rule name", "keyword": "topic", "ruleType": "trend_status|score_threshold|keyword_spike|competitor_activity", "targetStatus": "STRENGTHENING", "minScore": 75 } -> Creates an active real-time watchlist alert.
9. save_executive_report: { "focus": "optional focus" } -> Synthesizes and saves a formal AI Market Intelligence Report in AI Reports.
`;

class AgentService {
  getEmitter() {
    return agentEmitter;
  }

  async listSessions(limit = 25) {
    return await AgentSession.find({}, { updatedAt: -1 }, limit);
  }

  async getSession(id) {
    return await AgentSession.findById(id);
  }

  async deleteSession(id) {
    return await AgentSession.findByIdAndDelete(id);
  }

  _emit(sessionId, eventType, payload) {
    agentEmitter.emit(String(sessionId), {
      type: eventType,
      timestamp: new Date().toISOString(),
      ...payload
    });
  }

  /**
   * Executes one concrete Agent tool against real live services & DB
   */
  async executeTool(toolName, args = {}, userName = 'MarketSignal Agent') {
    const startMs = Date.now();
    try {
      switch (toolName) {
        case 'search_live_news': {
          const query = args.query || 'artificial intelligence';
          const limit = Math.min(12, Number(args.limit) || 8);
          const [gNews, hn] = await Promise.all([
            firecrawlService.searchGoogleNews(query, limit),
            firecrawlService.searchHackerNews(query, limit)
          ]);
          const articles = [...(gNews.articles || []), ...(hn.articles || [])].slice(0, limit * 2);
          return {
            ok: true,
            durationMs: Date.now() - startMs,
            summary: `Fetched ${articles.length} live stories from Google News (${gNews.articles?.length || 0}) and Hacker News (${hn.articles?.length || 0}) for "${query}".`,
            citations: articles.slice(0, 8).map(a => ({ title: a.title, url: a.url })),
            data: articles.slice(0, 12).map(a => ({
              title: a.title,
              source: a.sourceName,
              publishedAt: a.publishedAt,
              url: a.url,
              metrics: a.metrics,
              excerpt: (a.content || '').slice(0, 200)
            }))
          };
        }

        case 'search_github_trends': {
          const query = args.query || 'ai agents';
          const limit = Math.min(10, Number(args.limit) || 6);
          const gh = await firecrawlService.searchGitHubRepos(query, limit);
          return {
            ok: gh.success,
            durationMs: Date.now() - startMs,
            summary: `Found ${gh.articles?.length || 0} recently updated GitHub repositories for "${query}".`,
            citations: (gh.articles || []).slice(0, 6).map(a => ({ title: a.title, url: a.url })),
            data: (gh.articles || []).map(a => ({
              title: a.title,
              url: a.url,
              updatedAt: a.publishedAt,
              details: a.content,
              metrics: a.metrics
            }))
          };
        }

        case 'scrape_url': {
          const url = args.url;
          if (!url || !url.startsWith('http')) {
            return { ok: false, summary: 'Invalid URL provided.', data: null, citations: [] };
          }
          const scraped = await firecrawlService.scrapeUrl(url, { keyword: args.keyword || '' });
          return {
            ok: scraped.success,
            durationMs: Date.now() - startMs,
            summary: scraped.success
              ? `Scraped ${scraped.url} via ${scraped.source} (${scraped.articles?.length || 1} extracted items).`
              : `Could not scrape ${url}: ${scraped.error}`,
            citations: [{ title: scraped.title || url, url }],
            data: {
              title: scraped.title,
              source: scraped.source,
              excerpt: (scraped.content || '').slice(0, 1400),
              articles: (scraped.articles || []).slice(0, 6)
            }
          };
        }

        case 'query_stored_trends': {
          const q = (args.query || '').trim().toLowerCase();
          const status = (args.status || 'ALL').toUpperCase();
          const allTrends = await Trend.find({}, { trendScore: -1 });
          const allSignals = await Signal.find({}, { detectedAt: -1 }, 40);

          const matchedTrends = allTrends.filter(t => {
            const statusOk = status === 'ALL' || t.trendStatus === status;
            const textOk = !q || `${t.name} ${t.category} ${t.description} ${t.aiSummary}`.toLowerCase().includes(q);
            return statusOk && textOk;
          });

          const matchedSignals = allSignals.filter(s =>
            !q || `${s.title} ${s.content} ${(s.keywords || []).join(' ')} ${(s.entities || []).join(' ')}`.toLowerCase().includes(q)
          );

          return {
            ok: true,
            durationMs: Date.now() - startMs,
            summary: `Found ${matchedTrends.length} stored trend(s) and ${matchedSignals.length} recent signal(s)${q ? ` matching "${args.query}"` : ''}.`,
            citations: matchedSignals.slice(0, 5).map(s => ({ title: s.title, url: s.sourceUrl })),
            data: {
              trends: matchedTrends.slice(0, 8).map(t => ({
                id: t._id,
                name: t.name,
                category: t.category,
                status: t.trendStatus,
                score: t.trendScore,
                signals: t.signalCount,
                summary: t.aiSummary || t.description
              })),
              signals: matchedSignals.slice(0, 8).map(s => ({
                title: s.title,
                source: s.sourceName,
                sentiment: s.sentiment,
                detectedAt: s.detectedAt,
                url: s.sourceUrl
              }))
            }
          };
        }

        case 'inspect_memento': {
          const topic = args.topic || '';
          const memories = await mementoService.getAllMemories();
          const matched = topic
            ? memories.filter(m => m.topicName?.toLowerCase().includes(topic.toLowerCase()))
            : memories.slice(0, 5);

          const forecasts = matched.slice(0, 4).map(m => ({
            topicName: m.topicName,
            observations: (m.history || []).length,
            currentMentions: m.currentMentions,
            velocityRate: m.velocityRate,
            forecast: mementoService.forecastFromHistory(m.history || [], 70, m.currentMentions || 1)
          }));

          return {
            ok: true,
            durationMs: Date.now() - startMs,
            summary: `Retrieved Memento history & 7/14/30-day projections for ${forecasts.length} topic(s).`,
            citations: [],
            data: forecasts
          };
        }

        case 'run_discovery_scan': {
          const keyword = args.keyword || 'Emerging AI Technology';
          const urls = Array.isArray(args.urls) && args.urls.length > 0 ? args.urls : [];
          const result = await trendPipeline.runPipeline({ keyword, urls, includeLiveSearch: true });
          const trends = result.results?.trends || [];
          return {
            ok: result.status === 'completed',
            durationMs: Date.now() - startMs,
            summary: result.status === 'completed'
              ? `Executed full 10-step live pipeline for "${keyword}": persisted ${result.results?.totalSignals || 0} signals and ${trends.length} trends.`
              : `Pipeline failed: ${result.error}`,
            citations: (result.results?.signals || []).slice(0, 5).map(s => ({ title: s.title, url: s.sourceUrl })),
            data: {
              scanId: result.scanId,
              totalSignals: result.results?.totalSignals || 0,
              trends: trends.map(t => ({ name: t.name, status: t.trendStatus, score: t.trendScore }))
            }
          };
        }

        case 'scan_competitor': {
          const name = (args.name || '').trim();
          let websiteUrl = (args.websiteUrl || '').trim();
          if (!name && !websiteUrl) {
            return { ok: false, summary: 'Provide competitor name or websiteUrl.', data: null, citations: [] };
          }

          let comp = name ? await Competitor.findOne({ name: { $regex: `^${name}$`, $options: 'i' } }) : null;
          if (!comp && websiteUrl) {
            comp = await Competitor.create({
              name: name || websiteUrl.replace(/https?:\/\//i, '').split('/')[0],
              websiteUrl,
              productPages: [],
              industry: 'Technology & AI',
              trackingStatus: 'active',
              lastActivitySummary: 'Added by Autonomous Agent.',
              recentActivities: [],
              lastScannedAt: new Date()
            });
          } else if (!comp && name) {
            const guessSlug = name.toLowerCase().replace(/[^a-z0-9]/g, '');
            websiteUrl = `https://${guessSlug}.com`;
            comp = await Competitor.create({
              name,
              websiteUrl,
              productPages: [],
              industry: 'Technology & AI',
              trackingStatus: 'active',
              lastActivitySummary: 'Added by Autonomous Agent.',
              recentActivities: [],
              lastScannedAt: new Date()
            });
          }

          const pages = [comp.websiteUrl, ...(comp.productPages || [])].filter(Boolean);
          const scrapes = await firecrawlService.crawlUrls(pages.slice(0, 3), { keyword: comp.name });
          const primary = scrapes.find(s => s && s.success) || { url: comp.websiteUrl, content: '', articles: [] };
          const combinedText = scrapes.filter(s => s?.content).map(s => s.content).join('\n\n');
          const diffResult = llmService.computePageDiff(comp.lastContentSnapshot || '', combinedText);
          const newsRes = await firecrawlService.searchGoogleNews(comp.name, 6);
          const analysis = await llmService.analyzeCompetitorChanges(
            comp.name,
            primary,
            comp.lastActivitySummary,
            diffResult,
            newsRes.articles || []
          );

          const newActivities = (analysis.activities || []).map(a => ({ ...a, detectedAt: new Date() }));
          const updated = await Competitor.findByIdAndUpdate(comp._id, {
            lastActivitySummary: analysis.summary || comp.lastActivitySummary,
            lastContentSnapshot: combinedText.slice(0, 12000),
            lastDiffSummary: diffResult.hasPreviousSnapshot
              ? `+${diffResult.addedCount} added / -${diffResult.removedCount} removed`
              : 'Baseline snapshot captured',
            recentActivities: [...newActivities, ...(comp.recentActivities || [])].slice(0, 20),
            lastScannedAt: new Date()
          });
          await alertService.evaluateCompetitorUpdate(updated, newActivities);

          return {
            ok: true,
            durationMs: Date.now() - startMs,
            summary: `Scanned competitor "${updated.name}" (${newActivities.length} activities detected). ${analysis.summary}`,
            citations: newActivities.slice(0, 5).map(a => ({ title: a.title, url: a.sourceUrl || updated.websiteUrl })),
            data: {
              competitor: updated.name,
              websiteUrl: updated.websiteUrl,
              diffSummary: updated.lastDiffSummary,
              summary: analysis.summary,
              activities: newActivities.slice(0, 5)
            }
          };
        }

        case 'create_alert_rule': {
          const rule = await AlertRule.create({
            name: args.name || `Watch: ${args.keyword || 'Emerging Trend'}`,
            ruleType: args.ruleType || 'trend_status',
            keyword: args.keyword || '',
            targetStatus: (args.targetStatus || 'STRENGTHENING').toUpperCase(),
            minScore: Number(args.minScore) || 75,
            webhookUrl: args.webhookUrl || '',
            active: true,
            createdBy: userName,
            createdAt: new Date()
          });
          return {
            ok: true,
            durationMs: Date.now() - startMs,
            summary: `Created active Watchlist Alert rule "${rule.name}" (${rule.ruleType}${rule.keyword ? ` for "${rule.keyword}"` : ''}).`,
            citations: [],
            data: rule
          };
        }

        case 'save_executive_report': {
          const trends = await Trend.find({}, { trendScore: -1 });
          const signals = await Signal.find({}, { detectedAt: -1 }, 50);
          const sources = await Source.find({ active: true });
          const competitors = await Competitor.find();
          const reportData = await llmService.generateMarketReport({ trends, signals, sources, competitors });
          const title = args.focus
            ? `${reportData.title} — Focus: ${args.focus}`
            : reportData.title;

          const md = `# ${title}\n*Generated live on ${new Date().toLocaleString()} by Autonomous AI Agent*\n\n## Executive Summary\n${reportData.executiveSummary}\n\n## Top Emerging & Strengthening Trends\n${(reportData.topEmergingTrends || []).map(t => `- **${t.name}** [${t.status}]: ${t.insight}`).join('\n')}\n\n## Competitor Movements\n${(reportData.competitorActivitySummaries || []).map(c => `- ${c}`).join('\n')}\n\n## Strategic Opportunities\n${(reportData.strategicOpportunities || []).map((o, i) => `${i + 1}. ${o}`).join('\n')}\n\n## Potential Risks\n${(reportData.potentialMarketRisks || []).map(r => `- ${r}`).join('\n')}`;

          const saved = await Report.create({
            title,
            reportType: 'agent_brief',
            generatedContent: md,
            structuredData: reportData,
            generatedAt: new Date(),
            generatedBy: userName,
            metadata: {
              totalSignals: signals.length,
              totalTrends: trends.length,
              emergingCount: trends.filter(t => t.trendStatus === 'NEW').length,
              strengtheningCount: trends.filter(t => t.trendStatus === 'STRENGTHENING').length
            }
          });
          return {
            ok: true,
            durationMs: Date.now() - startMs,
            summary: `Generated and saved executive report "${saved.title}" (ID: ${saved._id}).`,
            citations: [],
            data: { reportId: saved._id, title: saved.title }
          };
        }

        default:
          return { ok: false, summary: `Unknown tool: ${toolName}`, data: null, citations: [] };
      }
    } catch (err) {
      return {
        ok: false,
        durationMs: Date.now() - startMs,
        summary: `Tool ${toolName} failed: ${err.message}`,
        data: null,
        citations: []
      };
    }
  }

  /**
   * Starts a live Autonomous Goal Run (executes multi-step tool loop & streams SSE)
   */
  async startAutonomousRun({ goal, sessionId = null, userName = 'Market Analyst' }) {
    const cleanGoal = String(goal || '').trim();
    if (!cleanGoal) throw new Error('Goal prompt is required.');

    let session;
    if (sessionId) {
      session = await AgentSession.findById(sessionId);
    }
    if (!session) {
      session = await AgentSession.create({
        title: cleanGoal.slice(0, 70),
        mode: 'autonomous',
        goal: cleanGoal,
        status: 'running',
        messages: [{ role: 'user', content: cleanGoal, timestamp: new Date() }],
        steps: [],
        createdBy: userName,
        createdAt: new Date(),
        updatedAt: new Date()
      });
    } else {
      const messages = [...(session.messages || []), { role: 'user', content: cleanGoal, timestamp: new Date() }];
      session = await AgentSession.findByIdAndUpdate(session._id, {
        goal: cleanGoal,
        status: 'running',
        messages,
        steps: [],
        updatedAt: new Date()
      });
    }

    const sid = String(session._id);
    // Run asynchronously so client immediately receives sessionId and attaches SSE
    setImmediate(() => this._executeAgentTurn(sid, cleanGoal, 'autonomous', userName));
    return session;
  }

  /**
   * Sends a conversational message in an existing or new Agent chat session
   */
  async sendChatMessage({ message, sessionId = null, userName = 'Market Analyst' }) {
    const cleanMsg = String(message || '').trim();
    if (!cleanMsg) throw new Error('Message is required.');

    let session;
    if (sessionId) {
      session = await AgentSession.findById(sessionId);
    }
    if (!session) {
      session = await AgentSession.create({
        title: cleanMsg.slice(0, 70),
        mode: 'chat',
        goal: cleanMsg,
        status: 'running',
        messages: [{ role: 'user', content: cleanMsg, timestamp: new Date() }],
        steps: [],
        createdBy: userName,
        createdAt: new Date(),
        updatedAt: new Date()
      });
    } else {
      const messages = [...(session.messages || []), { role: 'user', content: cleanMsg, timestamp: new Date() }];
      session = await AgentSession.findByIdAndUpdate(session._id, {
        status: 'running',
        messages,
        updatedAt: new Date()
      });
    }

    const sid = String(session._id);
    setImmediate(() => this._executeAgentTurn(sid, cleanMsg, 'chat', userName));
    return session;
  }

  async _executeAgentTurn(sessionId, userInput, mode, userName) {
    try {
      const session = await AgentSession.findById(sessionId);
      const steps = [...(session?.steps || [])];
      const collectedCitations = [];

      const recordStep = async (stepObj) => {
        steps.push(stepObj);
        await AgentSession.findByIdAndUpdate(sessionId, { steps, updatedAt: new Date() });
        this._emit(sessionId, 'step', { step: stepObj });
      };

      const addCitations = (list = []) => {
        for (const c of list) {
          if (c?.url && !collectedCitations.some(x => x.url === c.url)) {
            collectedCitations.push(c);
          }
        }
      };

      let finalAnswer = '';

      if (llmService.isConfigured()) {
        // Real LLM ReAct Tool-Calling Loop
        finalAnswer = await this._runLlmReactLoop({
          sessionId,
          userInput,
          historyMessages: session?.messages || [],
          stepsCountStart: steps.length,
          recordStep,
          addCitations,
          userName
        });
      }

      // Deterministic Real-Time Tool Orchestrator (runs if LLM unavailable or failed)
      if (!finalAnswer) {
        finalAnswer = await this._runDeterministicOrchestrator({
          userInput,
          mode,
          stepsCountStart: steps.length,
          recordStep,
          addCitations,
          userName
        });
      }

      const freshSession = await AgentSession.findById(sessionId);
      const updatedMessages = [
        ...(freshSession?.messages || []),
        {
          role: 'assistant',
          content: finalAnswer,
          citations: collectedCitations.slice(0, 12),
          timestamp: new Date()
        }
      ];

      const completed = await AgentSession.findByIdAndUpdate(sessionId, {
        status: 'completed',
        messages: updatedMessages,
        finalSummary: finalAnswer,
        updatedAt: new Date()
      });

      this._emit(sessionId, 'done', { session: completed });
    } catch (err) {
      console.error(`[AgentService] Error on session ${sessionId}:`, err);
      await AgentSession.findByIdAndUpdate(sessionId, {
        status: 'failed',
        finalSummary: `Agent run failed: ${err.message}`,
        updatedAt: new Date()
      });
      this._emit(sessionId, 'error', { error: err.message });
    }
  }

  async _runLlmReactLoop({ userInput, historyMessages, stepsCountStart, recordStep, addCitations, userName }) {
    const systemPrompt = `You are the MarketSignal Autonomous Intelligence Agent operating in REAL TIME (${new Date().toISOString()}).
You MUST use your live tools to fetch real-world web data, query stored trends/Memento history, or execute real platform actions before answering. Never fabricate URLs, statistics, or observations.

${TOOL_DESCRIPTIONS}

Respond STRICTLY in valid JSON with EITHER a tool call OR a final answer:
Tool call format:
{ "thought": "why I need this tool", "action": "tool_name", "args": { ... } }
Final answer format (only after gathering real observations):
{ "thought": "I now have verified real-time evidence", "finalAnswer": "Well-structured markdown answer citing real findings, timestamps, and source URLs." }`;

    const messages = [
      { role: 'system', content: systemPrompt },
      ...historyMessages.slice(-6).map(m => ({ role: m.role, content: m.content })),
      { role: 'user', content: `Current Goal / Question: ${userInput}` }
    ];

    for (let i = 0; i < 6; i++) {
      const raw = await llmService.chatCompletion(messages, { temperature: 0.2, jsonMode: true });
      if (!raw) return '';

      let parsed;
      try {
        parsed = llmService._cleanAndParseJSON(raw);
      } catch (e) {
        return raw;
      }

      if (parsed.finalAnswer) {
        await recordStep({
          stepNumber: stepsCountStart + i + 1,
          thought: parsed.thought || 'Synthesizing final intelligence response.',
          toolName: 'synthesize_answer',
          toolArgs: {},
          observation: 'Prepared final grounded Markdown briefing.',
          status: 'completed',
          timestamp: new Date()
        });
        return parsed.finalAnswer;
      }

      if (parsed.action) {
        const stepNum = stepsCountStart + i + 1;
        await recordStep({
          stepNumber: stepNum,
          thought: parsed.thought || `Executing ${parsed.action}`,
          toolName: parsed.action,
          toolArgs: parsed.args || {},
          observation: 'Executing live tool...',
          status: 'running',
          timestamp: new Date()
        });

        const toolRes = await this.executeTool(parsed.action, parsed.args || {}, userName);
        addCitations(toolRes.citations);

        await recordStep({
          stepNumber: stepNum,
          thought: parsed.thought || `Executed ${parsed.action}`,
          toolName: parsed.action,
          toolArgs: parsed.args || {},
          observation: `${toolRes.summary} (${toolRes.durationMs}ms)`,
          status: toolRes.ok ? 'completed' : 'failed',
          timestamp: new Date()
        });

        messages.push({ role: 'assistant', content: JSON.stringify(parsed) });
        messages.push({
          role: 'user',
          content: `Tool "${parsed.action}" Observation:\n${JSON.stringify({ summary: toolRes.summary, data: toolRes.data }).slice(0, 3500)}`
        });
      }
    }

    return '';
  }

  async _runDeterministicOrchestrator({ userInput, mode, stepsCountStart, recordStep, addCitations, userName }) {
    const lower = userInput.toLowerCase();
    const urlsInPrompt = userInput.match(/https?:\/\/[^\s,)]+/gi) || [];

    // Extract clean search keyword from natural language prompt
    const extractedTopic = userInput
      .replace(/https?:\/\/[^\s,)]+/gi, '')
      .replace(/\b(please|can you|could you|investigate|analyze|search|find|check|scan|discover|monitor|watch|alert|create|generate|save|report|competitor|compare|forecast|predict|explain|summarize|list|show|give|tell me about|what is happening with|what are|which|how|why|currently|right now|existing|stored|database|dashboard|latest|today|real time|real-time|trends?|signals?|on|in|for|about|between|with|and|the|a|an|my|our|to|of|is|are)\b/gi, ' ')
      .replace(/[?!.,]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    const focusQuery = extractedTopic.length >= 3 ? extractedTopic.slice(0, 80) : 'Artificial Intelligence';

    let stepIdx = stepsCountStart;
    const findings = {};

    const runStep = async (thought, toolName, toolArgs) => {
      stepIdx += 1;
      const runningStep = {
        stepNumber: stepIdx,
        thought,
        toolName,
        toolArgs,
        observation: 'Executing live operation...',
        status: 'running',
        timestamp: new Date()
      };
      await recordStep(runningStep);

      const res = await this.executeTool(toolName, toolArgs, userName);
      addCitations(res.citations);

      await recordStep({
        ...runningStep,
        observation: `${res.summary} (${res.durationMs || 0}ms)`,
        status: res.ok ? 'completed' : 'failed',
        timestamp: new Date()
      });
      return res;
    };

    // 1. Always inspect existing stored DB trends/signals first
    findings.db = await runStep(
      `Checking tracked database trends and signals related to "${focusQuery}".`,
      'query_stored_trends',
      { query: extractedTopic.length >= 3 ? focusQuery : '', status: 'ALL' }
    );

    // 2. Scrape explicit URLs if provided
    if (urlsInPrompt.length > 0) {
      findings.scrapes = [];
      for (const u of urlsInPrompt.slice(0, 3)) {
        const sr = await runStep(`Scraping live webpage/feed: ${u}`, 'scrape_url', { url: u, keyword: focusQuery });
        findings.scrapes.push(sr);
      }
    }

    // 3. Query real-time Google News + Hacker News
    findings.news = await runStep(
      `Searching live Google News and Hacker News feeds for "${focusQuery}".`,
      'search_live_news',
      { query: focusQuery, limit: 8 }
    );

    // 4. Query GitHub if tech/dev/open-source/agent/tool/github context
    if (/github|open[- ]source|repo|framework|agent|sdk|api|tool|code|ai|llm|model|dev/i.test(lower)) {
      findings.github = await runStep(
        `Checking recent open-source momentum on GitHub for "${focusQuery}".`,
        'search_github_trends',
        { query: focusQuery, limit: 6 }
      );
    }

    // 5. Inspect Memento history & forecast if velocity/compare/forecast/memento/why/trend asked
    if (mode === 'autonomous' || /forecast|predict|history|memento|velocity|trajectory|compare|trend/i.test(lower)) {
      findings.memento = await runStep(
        `Retrieving Memento longitudinal observations and 7/14/30-day projections.`,
        'inspect_memento',
        { topic: extractedTopic.length >= 3 ? focusQuery : '' }
      );
    }

    // 6. Execute Competitor scan if competitor/company audit requested
    if (/competitor|openai|anthropic|perplexity|google|microsoft|meta|compare\s+[A-Z]/i.test(userInput)) {
      const knownComps = ['OpenAI', 'Anthropic', 'Perplexity', 'Mistral', 'xAI'];
      const targetComp = knownComps.find(c => lower.includes(c.toLowerCase()));
      if (targetComp || urlsInPrompt.length > 0) {
        findings.competitor = await runStep(
          `Running live competitor intelligence scan & snapshot diff for ${targetComp || urlsInPrompt[0]}.`,
          'scan_competitor',
          { name: targetComp || '', websiteUrl: urlsInPrompt[0] || '' }
        );
      }
    }

    // 7. Persist live discovery scan if user wants to scan/discover/track/save signals in autonomous mode
    if (mode === 'autonomous' && /scan|discover|pipeline|track|ingest|collect|persist|investigate/i.test(lower)) {
      findings.pipeline = await runStep(
        `Executing 10-step live discovery pipeline to persist fresh signals and trends for "${focusQuery}".`,
        'run_discovery_scan',
        { keyword: focusQuery, urls: urlsInPrompt }
      );
    }

    // 8. Create watchlist alert if requested
    if (/\balert\b|\bnotify\b|\bwatch(list)?\b/i.test(lower)) {
      findings.alert = await runStep(
        `Registering real-time watchlist alert for "${focusQuery}".`,
        'create_alert_rule',
        {
          name: `Agent Watch: ${focusQuery}`,
          keyword: focusQuery,
          ruleType: 'keyword_spike',
          targetStatus: 'STRENGTHENING',
          minScore: 75
        }
      );
    }

    // 9. Generate & save report if requested
    if (/\breport\b|\bbrief(ing)?\b|\bsave\b/i.test(lower)) {
      findings.report = await runStep(
        `Compiling and saving formal Executive Intelligence Report.`,
        'save_executive_report',
        { focus: focusQuery }
      );
    }

    // Synthesize clear, factual Markdown response strictly from live tool results
    const lines = [];
    lines.push(`### Real-Time Intelligence Briefing: ${focusQuery}`);
    lines.push(`*Executed live at ${new Date().toLocaleString()}*\n`);

    if (findings.news?.data?.length > 0) {
      lines.push(`#### 1. Live Web & Developer Signals (${findings.news.data.length} stories retrieved)`);
      findings.news.data.slice(0, 6).forEach(item => {
        const dateStr = item.publishedAt ? new Date(item.publishedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'Live';
        const metricTag = item.metrics?.points ? ` (${item.metrics.points} pts, ${item.metrics.comments || 0} comments)` : '';
        lines.push(`- **[${item.title}](${item.url})** — *${item.source}* (${dateStr})${metricTag}`);
      });
      lines.push('');
    }

    if (findings.github?.data?.length > 0) {
      lines.push(`#### 2. Live Open-Source & GitHub Momentum`);
      findings.github.data.slice(0, 4).forEach(repo => {
        lines.push(`- **[${repo.title}](${repo.url})** — ${repo.details}`);
      });
      lines.push('');
    }

    if (findings.db?.data?.trends?.length > 0) {
      lines.push(`#### 3. Tracked Database Trends (${findings.db.data.trends.length} matching)`);
      findings.db.data.trends.slice(0, 5).forEach(t => {
        lines.push(`- **${t.name}** [${t.status}] — Score **${t.score}/100**, ${t.signals} signals: ${t.summary}`);
      });
      lines.push('');
    }

    if (findings.memento?.data?.length > 0) {
      lines.push(`#### 4. Memento Historical Trajectory & Forecasts`);
      findings.memento.data.slice(0, 3).forEach(m => {
        const p7 = m.forecast?.projections?.[0];
        const p30 = m.forecast?.projections?.[2];
        lines.push(`- **${m.topicName}**: ${m.observations} observation(s), momentum **${m.forecast?.momentum || 'baseline'}** (${m.velocityRate > 0 ? '+' : ''}${m.velocityRate || 0}% velocity). 7d forecast: ${p7?.projectedScore}/100 | 30d forecast: ${p30?.projectedScore}/100.`);
      });
      lines.push('');
    }

    if (findings.competitor?.ok) {
      lines.push(`#### 5. Competitor Snapshot & Diff (${findings.competitor.data.competitor})`);
      lines.push(`- ${findings.competitor.data.summary} (${findings.competitor.data.diffSummary})`);
      (findings.competitor.data.activities || []).slice(0, 3).forEach(a => {
        lines.push(`  - [${a.impactLevel?.toUpperCase()}] **${a.title}**`);
      });
      lines.push('');
    }

    const actionsExecuted = [];
    if (findings.pipeline?.ok) actionsExecuted.push(`Persisted **${findings.pipeline.data.totalSignals}** live signals and **${findings.pipeline.data.trends.length}** trends via 10-step discovery pipeline.`);
    if (findings.alert?.ok) actionsExecuted.push(`Created active watchlist alert **"${findings.alert.data.name}"**.`);
    if (findings.report?.ok) actionsExecuted.push(`Saved executive report **"${findings.report.data.title}"** to AI Reports.`);

    if (actionsExecuted.length > 0) {
      lines.push(`#### Executed Platform Actions`);
      actionsExecuted.forEach(a => lines.push(`- ✅ ${a}`));
    }

    return lines.join('\n');
  }
}

module.exports = new AgentService();
