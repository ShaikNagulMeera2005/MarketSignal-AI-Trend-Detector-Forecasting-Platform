import React, { useState, useEffect } from 'react';
import {
  Bell,
  Clock,
  Play,
  Plus,
  Trash2,
  Check,
  RefreshCw,
  Send,
  ExternalLink,
  ToggleLeft,
  ToggleRight,
  Zap
} from 'lucide-react';
import { alertsAPI, schedulerAPI } from '../services/api';
import { useNotification } from '../context/NotificationContext';

export const AlertsPage = () => {
  const { showSuccess, showError } = useNotification();

  const [scheduler, setScheduler] = useState(null);
  const [runningSweep, setRunningSweep] = useState(false);
  const [rules, setRules] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  // Create Rule form
  const [ruleName, setRuleName] = useState('');
  const [ruleType, setRuleType] = useState('keyword_spike');
  const [keyword, setKeyword] = useState('');
  const [targetStatus, setTargetStatus] = useState('STRENGTHENING');
  const [minScore, setMinScore] = useState(75);
  const [webhookUrl, setWebhookUrl] = useState('');
  const [creating, setCreating] = useState(false);

  const loadAll = async () => {
    try {
      setLoading(true);
      const [schedRes, rulesRes, eventsRes] = await Promise.all([
        schedulerAPI.getStatus(),
        alertsAPI.getRules(),
        alertsAPI.getEvents(50)
      ]);
      setScheduler(schedRes);
      setRules(rulesRes);
      setEvents(eventsRes.events || []);
    } catch (err) {
      showError(err.message || 'Failed to load alerts & scheduler.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleUpdateScheduler = async (patch) => {
    try {
      const res = await schedulerAPI.updateConfig(patch);
      setScheduler(res.config);
      showSuccess('Automated scheduler updated.');
    } catch (err) {
      showError(err.message);
    }
  };

  const handleRunSweepNow = async () => {
    setRunningSweep(true);
    try {
      const res = await schedulerAPI.runNow();
      if (res.alreadyRunning) {
        showError(res.message);
      } else {
        showSuccess(res.summary || 'Live market sweep completed!');
        loadAll();
      }
    } catch (err) {
      showError(err.message || 'Sweep failed.');
    } finally {
      setRunningSweep(false);
    }
  };

  const handleCreateRule = async (e) => {
    e.preventDefault();
    if (!ruleName.trim()) {
      showError('Please enter a rule name.');
      return;
    }
    setCreating(true);
    try {
      await alertsAPI.createRule({
        name: ruleName,
        ruleType,
        keyword,
        targetStatus,
        minScore: Number(minScore),
        webhookUrl
      });
      showSuccess('Watchlist alert rule created!');
      setRuleName('');
      setKeyword('');
      loadAll();
    } catch (err) {
      showError(err.message);
    } finally {
      setCreating(false);
    }
  };

  const handleTestWebhook = async () => {
    try {
      await alertsAPI.testWebhook(webhookUrl);
      showSuccess('Webhook test payload delivered!');
    } catch (err) {
      showError(err.message || 'Webhook delivery failed.');
    }
  };

  const handleToggleRule = async (id) => {
    try {
      await alertsAPI.toggleRule(id);
      loadAll();
    } catch (err) {
      showError(err.message);
    }
  };

  const handleDeleteRule = async (id) => {
    try {
      await alertsAPI.deleteRule(id);
      setRules(prev => prev.filter(r => r._id !== id));
      showSuccess('Alert rule removed.');
    } catch (err) {
      showError(err.message);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await alertsAPI.markAllRead();
      loadAll();
    } catch (err) {
      showError(err.message);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Automated Real-Time Scheduler Card */}
      <div className="bg-white dark:bg-[#180a0e] border border-slate-200/90 dark:border-red-950/60 rounded-2xl p-6 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-red-950/60 pb-4">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <Clock className="w-5 h-5 text-red-600" />
              Automated Real-Time Market Scheduler
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-medium">
              Continuously crawls active sources & competitors in the background, updates Memento memory, and evaluates watchlist alerts
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => handleUpdateScheduler({ enabled: !scheduler?.enabled })}
              className={`px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 border transition-colors ${
                scheduler?.enabled
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-700'
              }`}
            >
              {scheduler?.enabled ? <ToggleRight className="w-4 h-4" /> : <ToggleLeft className="w-4 h-4" />}
              {scheduler?.enabled ? 'Auto-Sync Enabled' : 'Paused'}
            </button>

            <button
              onClick={handleRunSweepNow}
              disabled={runningSweep}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white text-xs font-extrabold shadow-md shadow-red-500/25 flex items-center gap-1.5 disabled:opacity-50"
            >
              {runningSweep ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
              <span>{runningSweep ? 'Sweeping Live Feeds...' : 'Run Live Sweep Now'}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">
              Sweep Interval
            </label>
            <select
              value={scheduler?.intervalMinutes || 60}
              onChange={(e) => handleUpdateScheduler({ intervalMinutes: Number(e.target.value) })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-red-950/60 bg-slate-50 dark:bg-red-950/20 text-xs font-bold text-slate-900 dark:text-white"
            >
              <option value={15}>Every 15 Minutes</option>
              <option value={30}>Every 30 Minutes</option>
              <option value={60}>Every 1 Hour</option>
              <option value={360}>Every 6 Hours</option>
              <option value={1440}>Daily (24 Hours)</option>
            </select>
          </div>

          <label className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(scheduler?.scanSources)}
              onChange={(e) => handleUpdateScheduler({ scanSources: e.target.checked })}
              className="rounded text-red-600 focus:ring-red-500"
            />
            Scan Active Sources
          </label>

          <label className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(scheduler?.scanCompetitors)}
              onChange={(e) => handleUpdateScheduler({ scanCompetitors: e.target.checked })}
              className="rounded text-red-600 focus:ring-red-500"
            />
            Scan Competitors & Diffs
          </label>

          <label className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(scheduler?.evaluateAlerts)}
              onChange={(e) => handleUpdateScheduler({ evaluateAlerts: e.target.checked })}
              className="rounded text-red-600 focus:ring-red-500"
            />
            Evaluate Alert Rules
          </label>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-red-950/20 border border-slate-200/80 dark:border-red-950/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div className="text-slate-600 dark:text-slate-300 font-medium">
            <span className="font-bold text-slate-900 dark:text-white">Last Sweep: </span>
            {scheduler?.lastRunSummary || 'Pending'}
          </div>
          <div className="text-[11px] font-mono text-red-600 dark:text-red-400 whitespace-nowrap">
            Next Run: {scheduler?.nextRunAt ? new Date(scheduler.nextRunAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Paused'}
          </div>
        </div>
      </div>

      {/* Rules + Triggered Alerts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Watchlist Rules (5 cols) */}
        <div className="lg:col-span-5 space-y-5">
          <form onSubmit={handleCreateRule} className="bg-white dark:bg-[#180a0e] border border-slate-200/90 dark:border-red-950/60 rounded-2xl p-5 shadow-sm space-y-3.5">
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <Plus className="w-4 h-4 text-red-600" />
              Create Watchlist Alert Rule
            </h3>

            <input
              type="text"
              value={ruleName}
              onChange={(e) => setRuleName(e.target.value)}
              placeholder="Rule Name (e.g. Agentic AI Surge Watch)"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-red-950/60 bg-slate-50 dark:bg-red-950/20 text-xs text-slate-900 dark:text-white"
              required
            />

            <div className="grid grid-cols-2 gap-2.5">
              <select
                value={ruleType}
                onChange={(e) => setRuleType(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-red-950/60 bg-slate-50 dark:bg-red-950/20 text-xs font-bold text-slate-900 dark:text-white"
              >
                <option value="keyword_spike">Keyword Spike</option>
                <option value="trend_status">Trend Status Change</option>
                <option value="score_threshold">Score Threshold</option>
                <option value="competitor_activity">Competitor Launch</option>
              </select>

              {ruleType === 'trend_status' ? (
                <select
                  value={targetStatus}
                  onChange={(e) => setTargetStatus(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-200 dark:border-red-950/60 bg-slate-50 dark:bg-red-950/20 text-xs font-bold text-slate-900 dark:text-white"
                >
                  <option value="NEW">Status: NEW</option>
                  <option value="STRENGTHENING">Status: STRENGTHENING</option>
                  <option value="DECLINING">Status: DECLINING</option>
                  <option value="FADING">Status: FADING</option>
                </select>
              ) : ruleType === 'score_threshold' ? (
                <input
                  type="number"
                  min={10}
                  max={100}
                  value={minScore}
                  onChange={(e) => setMinScore(e.target.value)}
                  placeholder="Min Score"
                  className="px-3 py-2 rounded-xl border border-slate-200 dark:border-red-950/60 bg-slate-50 dark:bg-red-950/20 text-xs text-slate-900 dark:text-white"
                />
              ) : (
                <div className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-red-950/20 text-[11px] text-slate-400 flex items-center">
                  Triggers on match
                </div>
              )}
            </div>

            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Filter Keyword / Competitor (optional for score/launch)"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-red-950/60 bg-slate-50 dark:bg-red-950/20 text-xs text-slate-900 dark:text-white"
            />

            <div className="flex gap-2">
              <input
                type="url"
                value={webhookUrl}
                onChange={(e) => setWebhookUrl(e.target.value)}
                placeholder="Optional Slack/Discord/Webhook URL"
                className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-red-950/60 bg-slate-50 dark:bg-red-950/20 text-xs font-mono text-slate-900 dark:text-white"
              />
              <button
                type="button"
                onClick={handleTestWebhook}
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-red-950/60 text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-red-600 flex items-center gap-1"
              >
                <Send className="w-3.5 h-3.5" /> Test
              </button>
            </div>

            <button
              type="submit"
              disabled={creating}
              className="w-full py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-extrabold flex items-center justify-center gap-1.5"
            >
              <Zap className="w-3.5 h-3.5" />
              {creating ? 'Creating Rule...' : 'Save Alert Rule'}
            </button>
          </form>

          {/* Active Rules List */}
          <div className="bg-white dark:bg-[#180a0e] border border-slate-200/90 dark:border-red-950/60 rounded-2xl p-5 shadow-sm space-y-3">
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
              Active Watchlist Rules ({rules.length})
            </h3>
            <div className="space-y-2.5">
              {rules.map((r) => (
                <div
                  key={r._id}
                  className="p-3 rounded-xl bg-slate-50 dark:bg-red-950/20 border border-slate-200/80 dark:border-red-950/40 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-900 dark:text-white truncate">{r.name}</span>
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-red-50 dark:bg-red-950 text-red-600 dark:text-red-300">
                        {r.ruleType}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {r.keyword ? `Keyword: "${r.keyword}"` : 'All tracked entities'}
                      {r.ruleType === 'score_threshold' ? ` • Score >= ${r.minScore}` : ''}
                      {r.ruleType === 'trend_status' ? ` • Status = ${r.targetStatus}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <button
                      onClick={() => handleToggleRule(r._id)}
                      className={`px-2 py-1 rounded text-[10px] font-bold ${
                        r.active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {r.active ? 'Active' : 'Paused'}
                    </button>
                    <button
                      onClick={() => handleDeleteRule(r._id)}
                      className="p-1.5 text-slate-400 hover:text-red-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Triggered Alert Feed (7 cols) */}
        <div className="lg:col-span-7 bg-white dark:bg-[#180a0e] border border-slate-200/90 dark:border-red-950/60 rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <Bell className="w-5 h-5 text-red-600" />
              Real-Time Alert Feed ({events.length})
            </h3>
            {events.some(e => !e.read) && (
              <button
                onClick={handleMarkAllRead}
                className="px-3 py-1.5 rounded-xl bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-300 text-xs font-bold flex items-center gap-1"
              >
                <Check className="w-3.5 h-3.5" /> Mark All Read
              </button>
            )}
          </div>

          {loading ? (
            <div className="py-10 text-center text-xs text-slate-400">Loading alerts...</div>
          ) : events.length === 0 ? (
            <div className="py-14 text-center text-xs text-slate-400">
              No alert events triggered yet. Run a live sweep or trend scan to evaluate your rules.
            </div>
          ) : (
            <div className="space-y-3 max-h-[600px] overflow-y-auto pr-1">
              {events.map((ev) => (
                <div
                  key={ev._id}
                  className={`p-4 rounded-xl border transition-colors ${
                    !ev.read
                      ? 'bg-red-50/40 dark:bg-red-950/30 border-red-200 dark:border-red-900/60'
                      : 'bg-slate-50/70 dark:bg-red-950/15 border-slate-200/80 dark:border-red-950/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        ev.severity === 'high'
                          ? 'bg-red-600 text-white'
                          : 'bg-amber-500/20 text-amber-600 dark:text-amber-300'
                      }`}>
                        {ev.severity}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-500">{ev.ruleName}</span>
                    </div>
                    <span className="text-[11px] text-slate-400">
                      {new Date(ev.createdAt).toLocaleString()}
                    </span>
                  </div>

                  <h4 className="text-sm font-extrabold text-slate-900 dark:text-white">{ev.title}</h4>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{ev.message}</p>

                  {ev.sourceUrl && (
                    <a
                      href={ev.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-red-600 hover:underline mt-2"
                    >
                      Inspect Source <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
