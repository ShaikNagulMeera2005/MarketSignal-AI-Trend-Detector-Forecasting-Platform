const http = require('http');
const assert = require('assert');
const firecrawlService = require('../src/services/firecrawlService');
const llmService = require('../src/services/llmService');
const mementoService = require('../src/services/mementoService');
const { User, AlertRule, AgentSession } = require('../src/models/repository');

function request(method, urlPath, body = null, token = null) {
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : null;
    const req = http.request(
      {
        hostname: 'localhost',
        port: Number(process.env.PORT || 5000),
        path: urlPath,
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(payload ? { 'Content-Length': Buffer.byteLength(payload) } : {}),
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        }
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => {
          let parsed = data;
          try {
            parsed = JSON.parse(data);
          } catch (_) {}
          resolve({ status: res.statusCode, data: parsed, headers: res.headers });
        });
      }
    );
    req.on('error', reject);
    req.setTimeout(25000, () => req.destroy(new Error(`Timeout on ${method} ${urlPath}`)));
    if (payload) req.write(payload);
    req.end();
  });
}

async function runTests() {
  console.log('=== MarketSignal AI Real-Time & Agent Feature Integration Tests ===');

  // 1. Test Real-Time Feed Connectors directly
  console.log('[1/6] Testing live HN, Google News, and GitHub connectors...');
  const [hn, gnews, gh] = await Promise.all([
    firecrawlService.searchHackerNews('AI', 3),
    firecrawlService.searchGoogleNews('artificial intelligence', 3),
    firecrawlService.searchGitHubRepos('ai agents', 3)
  ]);
  assert(hn.success && hn.articles.length > 0, 'Hacker News live API should return real articles');
  assert(gnews.success && gnews.articles.length > 0, 'Google News RSS should return real articles');
  assert(gh.success && gh.articles.length > 0, 'GitHub API should return real repositories');
  console.log(`   OK: HN=${hn.articles.length}, GNews=${gnews.articles.length}, GitHub=${gh.articles.length}`);

  // 2. Test Statistical NLP + Page Diff + Memento Regression Forecast
  console.log('[2/6] Testing statistical NLP, page diffing, and Memento regression forecast...');
  const extracted = await llmService.extractSignalsAndTopics([hn, gnews], 'AI');
  assert(extracted.signals.length > 0, 'NLP should extract signals from live articles');
  assert(extracted.candidateTopics.length > 0, 'NLP should cluster real candidate topics');

  const diff = llmService.computePageDiff(
    'OpenAI builds foundational models for general tasks.\nPricing starts at standard tier.',
    'OpenAI builds foundational models for general tasks.\nIntroducing autonomous Operator agent workflows for enterprise teams.'
  );
  assert(diff.hasPreviousSnapshot === true && diff.addedCount === 1 && diff.removedCount === 1, 'Page diff must detect added and removed lines');

  const forecast = mementoService.forecastFromHistory([
    { timestamp: new Date(Date.now() - 86400000 * 6), mentions: 10, score: 55 },
    { timestamp: new Date(Date.now() - 86400000 * 3), mentions: 20, score: 70 },
    { timestamp: new Date(), mentions: 30, score: 85 }
  ]);
  assert(forecast.momentum === 'accelerating', 'Forecast should detect accelerating momentum');
  assert(forecast.projections.length === 3, 'Forecast should output 7d/14d/30d projections');
  console.log('   OK: NLP, Diff, and Regression Forecast verified.');

  // 3. Boot Server In-Process
  console.log('[3/6] Booting server in-process...');
  require('../src/index');

  let ready = false;
  for (let i = 0; i < 20; i++) {
    try {
      await new Promise((r) => setTimeout(r, 800));
      const h = await request('GET', '/api/health');
      if (h.status === 200) {
        ready = true;
        break;
      }
    } catch (_) {}
  }
  assert(ready, 'Server must start and answer /api/health');

  let testAnalystEmail = `test.analyst.${Date.now()}@marketsignal.ai`;
  let createdRuleId = null;
  let createdAgentSessionId = null;

  try {
    // 4. Test RBAC enforcement on System endpoints
    console.log('[4/6] Testing JWT auth & RBAC enforcement...');
    const unauthKeys = await request('POST', '/api/system/keys', { preferredLlmProvider: 'auto' });
    assert.strictEqual(unauthKeys.status, 401, 'Unauthenticated POST /api/system/keys must return 401');

    const regRes = await request('POST', '/api/auth/register', {
      name: 'RBAC Test Analyst',
      email: testAnalystEmail,
      password: 'TestPassword123!'
    });
    assert.strictEqual(regRes.status, 201, 'Register should create standard analyst user');
    const analystToken = regRes.data.token;

    const forbiddenKeys = await request('POST', '/api/system/keys', { preferredLlmProvider: 'auto' }, analystToken);
    assert.strictEqual(forbiddenKeys.status, 403, 'Standard analyst role must receive 403 on admin endpoint');

    const adminLogin = await request('POST', '/api/auth/guest-login');
    assert.strictEqual(adminLogin.status, 200, 'Lead analyst login must succeed');
    const adminToken = adminLogin.data.token;

    const allowedKeys = await request('POST', '/api/system/keys', { preferredLlmProvider: 'auto' }, adminToken);
    assert.strictEqual(allowedKeys.status, 200, 'Lead analyst must be allowed to update system settings');
    console.log('   OK: RBAC 401/403/200 enforced.');

    // 5. Test Scheduler, Alerts, Signals CSV, Trend Compare & Notes, Reports Export
    console.log('[5/6] Testing Scheduler, Alerts, Signals CSV, Trend Compare & Notes...');
    const schedRes = await request('GET', '/api/scheduler/status');
    assert.strictEqual(schedRes.status, 200, 'Scheduler status should return 200');

    const ruleRes = await request('POST', '/api/alerts/rules', {
      name: 'Integration Test Alert Rule',
      ruleType: 'keyword_spike',
      keyword: 'AI'
    }, adminToken);
    assert.strictEqual(ruleRes.status, 201, 'Create alert rule must return 201');
    createdRuleId = ruleRes.data.rule._id;

    const signalsCsv = await request('GET', '/api/signals/export/csv');
    assert.strictEqual(signalsCsv.status, 200, 'Signals CSV export must return 200');
    assert(String(signalsCsv.data).startsWith('Title,Source,Category'), 'Signals CSV must have expected header');

    const trendsCsv = await request('GET', '/api/trends/export/csv');
    assert.strictEqual(trendsCsv.status, 200, 'Trends CSV export must return 200');

    const trendsRes = await request('GET', '/api/trends');
    assert.strictEqual(trendsRes.status, 200);
    if (Array.isArray(trendsRes.data) && trendsRes.data.length >= 1) {
      const firstId = trendsRes.data[0]._id;
      const compareRes = await request('GET', `/api/trends/compare?ids=${trendsRes.data.slice(0, 2).map(t => t._id).join(',')}`);
      assert.strictEqual(compareRes.status, 200, 'Trend compare endpoint must succeed');
      assert(Array.isArray(compareRes.data.trends), 'Compare result must include trends array');

      const noteRes = await request('POST', `/api/trends/${firstId}/notes`, { text: 'Temp verification note' }, adminToken);
      assert.strictEqual(noteRes.status, 201, 'Adding trend note must succeed');
      const noteId = noteRes.data.note._id;
      const delNoteRes = await request('DELETE', `/api/trends/${firstId}/notes/${noteId}`, null, adminToken);
      assert.strictEqual(delNoteRes.status, 200, 'Deleting trend note must succeed');
    }
    console.log('   OK: Scheduler, Alerts, CSV, Compare, and Notes verified.');

    // 6. Test Autonomous AI Agent end-to-end execution
    console.log('[6/6] Testing Autonomous AI Market Agent live execution...');
    const agentRun = await request('POST', '/api/agent/autonomous', {
      goal: 'Search live news and GitHub for AI agents and inspect Memento forecasts'
    }, adminToken);
    assert.strictEqual(agentRun.status, 202, 'Agent autonomous run must return 202');
    createdAgentSessionId = agentRun.data.sessionId;

    let completedSession = null;
    for (let i = 0; i < 30; i++) {
      await new Promise((r) => setTimeout(r, 1000));
      const sRes = await request('GET', `/api/agent/sessions/${createdAgentSessionId}`);
      if (sRes.data?.status === 'completed' || sRes.data?.status === 'failed') {
        completedSession = sRes.data;
        break;
      }
    }
    assert(completedSession && completedSession.status === 'completed', `Agent must complete cleanly, got: ${completedSession?.status}`);
    assert(Array.isArray(completedSession.steps) && completedSession.steps.length >= 2, 'Agent must execute multiple live tool steps');
    assert(completedSession.finalSummary && completedSession.finalSummary.length > 50, 'Agent must return substantive cited summary');
    console.log(`   OK: Agent executed ${completedSession.steps.length} live steps and generated briefing.`);

    console.log('✅ ALL INTEGRATION & REAL-TIME FEATURE TESTS PASSED!');
  } finally {
    // Cleanup temporary test artifacts
    if (createdRuleId) await AlertRule.findByIdAndDelete(createdRuleId).catch(() => {});
    if (createdAgentSessionId) await AgentSession.findByIdAndDelete(createdAgentSessionId).catch(() => {});
    await User.deleteMany({ email: testAnalystEmail }).catch(() => {});
  }

  process.exit(0);
}

runTests().catch((err) => {
  console.error('❌ Feature test failed:', err);
  process.exit(1);
});
