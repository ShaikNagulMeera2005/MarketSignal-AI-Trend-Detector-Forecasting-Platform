import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Settings,
  Database,
  Flame,
  Brain,
  Cpu,
  Key,
  Save,
  RefreshCw,
  Download,
  ShieldCheck,
  Users,
  LogIn
} from 'lucide-react';
import { systemAPI, trendsAPI, signalsAPI, authAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';

export const SettingsPage = () => {
  const { user, isAuthenticated } = useAuth();
  const { showSuccess, showError } = useNotification();

  const [systemStatus, setSystemStatus] = useState(null);
  const [usersList, setUsersList] = useState([]);
  const [loading, setLoading] = useState(true);

  const [firecrawlKey, setFirecrawlKey] = useState('');
  const [geminiKey, setGeminiKey] = useState('');
  const [openaiKey, setOpenaiKey] = useState('');
  const [preferredProvider, setPreferredProvider] = useState('auto');
  const [geminiModel, setGeminiModel] = useState('gemini-3.5-flash-lite');
  const [openaiModel, setOpenaiModel] = useState('gpt-4o-mini');
  const [defaultWebhookUrl, setDefaultWebhookUrl] = useState('');

  const [savingKeys, setSavingKeys] = useState(false);
  const [syncingLive, setSyncingLive] = useState(false);

  const isPrivileged = user && ['lead_analyst', 'admin'].includes(user.role);

  const fetchStatus = async () => {
    try {
      setLoading(true);
      const res = await systemAPI.getStatus();
      setSystemStatus(res);
      if (res.config) {
        setPreferredProvider(res.config.preferredLlmProvider || 'auto');
        setGeminiModel(res.config.geminiModel || 'gemini-3.5-flash-lite');
        setOpenaiModel(res.config.openaiModel || 'gpt-4o-mini');
        setDefaultWebhookUrl(res.config.defaultWebhookUrl || '');
      }
      if (isPrivileged) {
        try {
          const users = await authAPI.listUsers();
          setUsersList(users);
        } catch (_) {}
      }
    } catch (err) {
      showError('Failed to fetch system diagnostics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStatus();
  }, [user?.role]);

  const handleSaveKeys = async (e) => {
    e.preventDefault();
    setSavingKeys(true);
    try {
      const payload = {
        preferredLlmProvider: preferredProvider,
        geminiModel,
        openaiModel,
        defaultWebhookUrl
      };
      if (firecrawlKey.trim()) payload.firecrawlApiKey = firecrawlKey.trim();
      if (geminiKey.trim()) payload.geminiApiKey = geminiKey.trim();
      if (openaiKey.trim()) payload.openaiApiKey = openaiKey.trim();

      await systemAPI.updateKeys(payload);
      setFirecrawlKey('');
      setGeminiKey('');
      setOpenaiKey('');
      showSuccess('Settings & API keys saved and persisted!');
      fetchStatus();
    } catch (err) {
      showError(err.message || 'Sign in as Lead Analyst or Admin to update settings.');
    } finally {
      setSavingKeys(false);
    }
  };

  const handleLiveSync = async () => {
    if (!window.confirm('Clear stored data and perform a fresh real-time sync from live feeds?')) return;
    setSyncingLive(true);
    try {
      const res = await systemAPI.liveSync();
      showSuccess(res.result?.summary || 'Real-time live market sync complete!');
      fetchStatus();
    } catch (err) {
      showError(err.message || 'Sign in as Lead Analyst or Admin to run full purge & live sync.');
    } finally {
      setSyncingLive(false);
    }
  };

  const handleRoleChange = async (userId, newRole) => {
    try {
      await authAPI.updateUserRole(userId, newRole);
      showSuccess('Updated team member role.');
      fetchStatus();
    } catch (err) {
      showError(err.message);
    }
  };

  const handleExportJson = async () => {
    try {
      const [trends, signals] = await Promise.all([
        trendsAPI.getAll(),
        signalsAPI.getAll({ limit: 500 })
      ]);
      const exportObject = {
        exportedAt: new Date().toISOString(),
        platform: 'MarketSignal AI – Real-Time Intelligence',
        trendsCount: trends.length,
        signalsCount: signals.length,
        trends,
        signals
      };

      const blob = new Blob([JSON.stringify(exportObject, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `MarketSignal_AI_Export_${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      showSuccess('Exported MarketSignal dataset as JSON!');
    } catch (err) {
      showError('Failed to export dataset.');
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300 max-w-5xl">
      <div>
        <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
          <Settings className="w-6 h-6 text-red-600" />
          System Settings, API Persistence & RBAC
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 font-medium">
          Configure Firecrawl, Gemini, OpenAI, default webhooks, live data exports, and role-based workspace access
        </p>
      </div>

      {!isPrivileged && (
        <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs text-amber-800 dark:text-amber-200 font-medium">
            <strong>RBAC Protection Active:</strong> {isAuthenticated ? `Your role (${user?.role}) is read-only for admin controls.` : 'Sign in as a Lead Analyst or Admin'} to save API keys, trigger full live resyncs, or manage team roles.
          </div>
          {!isAuthenticated && (
            <Link
              to="/login"
              className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold inline-flex items-center gap-1.5 self-start sm:self-auto"
            >
              <LogIn className="w-3.5 h-3.5" /> Sign In
            </Link>
          )}
        </div>
      )}

      {/* Diagnostics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-white dark:bg-[#180a0e] border border-slate-200/90 dark:border-red-950/60 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Database</span>
            <Database className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-sm font-extrabold text-slate-900 dark:text-white">
            {loading ? '...' : systemStatus?.database?.mode || 'Connected'}
          </div>
          <p className="text-[11px] text-slate-500 mt-1 truncate">
            {systemStatus?.database?.isMongoose ? 'Live MongoDB Server' : 'Persistent JSON Store'}
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-[#180a0e] border border-slate-200/90 dark:border-red-950/60 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Crawl Engine</span>
            <Flame className="w-4 h-4 text-red-600" />
          </div>
          <div className="text-sm font-extrabold text-slate-900 dark:text-white">
            {systemStatus?.integrations?.firecrawl?.configured ? 'Firecrawl API + Live' : 'Live Multi-Feed'}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">RSS, HN, Google News, GitHub</p>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-[#180a0e] border border-slate-200/90 dark:border-red-950/60 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Memory Engine</span>
            <Brain className="w-4 h-4 text-rose-600" />
          </div>
          <div className="text-sm font-extrabold text-slate-900 dark:text-white">Memento + Forecast</div>
          <p className="text-[11px] text-slate-500 mt-1">Regression & velocity tracking</p>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-[#180a0e] border border-slate-200/90 dark:border-red-950/60 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Reasoning AI</span>
            <Cpu className="w-4 h-4 text-red-600" />
          </div>
          <div className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
            {systemStatus?.integrations?.llm?.provider || 'Statistical NLP'}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            {systemStatus?.integrations?.llm?.configured ? 'Live LLM Active' : 'Statistical NLP Engine'}
          </p>
        </div>
      </div>

      {/* API Keys & Provider Configuration */}
      <div className="bg-white dark:bg-[#180a0e] border border-slate-200/90 dark:border-red-950/60 rounded-2xl p-6 shadow-sm">
        <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2 mb-2">
          <Key className="w-5 h-5 text-red-600" />
          Persisted AI, Crawling & Webhook Configuration
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-5 leading-relaxed font-medium">
          Keys saved here persist across restarts. Leave a key input blank to retain its currently saved value.
        </p>

        <form onSubmit={handleSaveKeys} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                Preferred LLM Provider
              </label>
              <select
                value={preferredProvider}
                onChange={(e) => setPreferredProvider(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-red-950/60 bg-slate-50 dark:bg-red-950/20 text-xs font-bold"
              >
                <option value="auto">Auto (Gemini → OpenAI → NLP)</option>
                <option value="gemini">Google Gemini</option>
                <option value="openai">OpenAI</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                Gemini Model
              </label>
              <input
                type="text"
                value={geminiModel}
                onChange={(e) => setGeminiModel(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-red-950/60 bg-slate-50 dark:bg-red-950/20 text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                OpenAI Model
              </label>
              <input
                type="text"
                value={openaiModel}
                onChange={(e) => setOpenaiModel(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-red-950/60 bg-slate-50 dark:bg-red-950/20 text-xs font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
              Firecrawl API Key {systemStatus?.config?.hasFirecrawlKey && <span className="text-emerald-600">(Configured: {systemStatus.config.maskedKeys?.firecrawlApiKey})</span>}
            </label>
            <input
              type="password"
              value={firecrawlKey}
              onChange={(e) => setFirecrawlKey(e.target.value)}
              placeholder="fc-... (leave blank to keep existing)"
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-red-950/60 bg-slate-50 dark:bg-red-950/20 text-xs font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
              Google Gemini API Key {systemStatus?.config?.hasGeminiKey && <span className="text-emerald-600">(Configured: {systemStatus.config.maskedKeys?.geminiApiKey})</span>}
            </label>
            <input
              type="password"
              value={geminiKey}
              onChange={(e) => setGeminiKey(e.target.value)}
              placeholder="AIzaSy... (leave blank to keep existing)"
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-red-950/60 bg-slate-50 dark:bg-red-950/20 text-xs font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
              OpenAI API Key {systemStatus?.config?.hasOpenaiKey && <span className="text-emerald-600">(Configured: {systemStatus.config.maskedKeys?.openaiApiKey})</span>}
            </label>
            <input
              type="password"
              value={openaiKey}
              onChange={(e) => setOpenaiKey(e.target.value)}
              placeholder="sk-... (leave blank to keep existing)"
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-red-950/60 bg-slate-50 dark:bg-red-950/20 text-xs font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
              Default Alert Webhook URL (Slack / Discord / Custom)
            </label>
            <input
              type="url"
              value={defaultWebhookUrl}
              onChange={(e) => setDefaultWebhookUrl(e.target.value)}
              placeholder="https://hooks.slack.com/services/..."
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-red-950/60 bg-slate-50 dark:bg-red-950/20 text-xs font-mono"
            />
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={savingKeys}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 text-white font-bold text-xs shadow-md shadow-red-500/25 flex items-center gap-2 disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{savingKeys ? 'Persisting...' : 'Save & Persist Configuration'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Live Data Sync & Exports */}
      <div className="bg-white dark:bg-[#180a0e] border border-slate-200/90 dark:border-red-950/60 rounded-2xl p-6 shadow-sm space-y-4">
        <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
          <Brain className="w-5 h-5 text-red-600" />
          Live Intelligence Data Sync & Exports
        </h3>
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={handleLiveSync}
            disabled={syncingLive}
            className="px-4 py-2.5 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 hover:bg-red-100 text-red-600 dark:text-red-400 font-bold text-xs flex items-center gap-2 disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${syncingLive ? 'animate-spin' : ''}`} />
            <span>{syncingLive ? 'Syncing Real-Time Feeds...' : 'Purge & Resync Live Real-Time Feeds'}</span>
          </button>

          <a
            href={trendsAPI.exportCsvUrl()}
            download
            className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold text-xs flex items-center gap-2"
          >
            <Download className="w-4 h-4" /> Export Trends (CSV)
          </a>

          <a
            href={signalsAPI.exportCsvUrl()}
            download
            className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold text-xs flex items-center gap-2"
          >
            <Download className="w-4 h-4" /> Export Signals (CSV)
          </a>

          <button
            onClick={handleExportJson}
            className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold text-xs flex items-center gap-2"
          >
            <Download className="w-4 h-4" /> Export All (JSON)
          </button>
        </div>
      </div>

      {/* RBAC Team Management */}
      {isPrivileged && usersList.length > 0 && (
        <div className="bg-white dark:bg-[#180a0e] border border-slate-200/90 dark:border-red-950/60 rounded-2xl p-6 shadow-sm space-y-4">
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <Users className="w-5 h-5 text-red-600" />
            Workspace Team & Role-Based Access Control (RBAC)
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-red-950/60 text-[11px] font-bold uppercase text-slate-400">
                  <th className="py-2 px-3">Name</th>
                  <th className="py-2 px-3">Email</th>
                  <th className="py-2 px-3">Role</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-red-950/40">
                {usersList.map((u) => (
                  <tr key={u.id}>
                    <td className="py-2.5 px-3 font-bold text-slate-900 dark:text-white">{u.name}</td>
                    <td className="py-2.5 px-3 text-slate-500">{u.email}</td>
                    <td className="py-2.5 px-3">
                      <select
                        value={u.role}
                        onChange={(e) => handleRoleChange(u.id, e.target.value)}
                        className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-red-950/60 bg-slate-50 dark:bg-red-950/20 text-xs font-bold"
                      >
                        <option value="analyst">analyst</option>
                        <option value="lead_analyst">lead_analyst</option>
                        <option value="admin">admin</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Session Card */}
      <div className="bg-white dark:bg-[#180a0e] border border-slate-200/90 dark:border-red-950/60 rounded-2xl p-6 shadow-sm flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-red-600 to-rose-600 flex items-center justify-center text-white font-extrabold text-lg uppercase shadow-lg shadow-red-500/25">
            {user?.name ? user.name[0] : 'G'}
          </div>
          <div>
            <h4 className="text-sm font-extrabold text-slate-900 dark:text-white">
              {user?.name || 'Workspace Guest'}
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
              {user?.email || 'Not signed in'} • Role: <span className="font-extrabold text-red-600 uppercase">{user?.role || 'guest'}</span>
            </p>
          </div>
        </div>

        <span className={`px-3 py-1 rounded-full text-xs font-bold border ${
          isAuthenticated ? 'bg-emerald-50 text-emerald-600 border-emerald-500/30' : 'bg-slate-100 text-slate-500 border-slate-300'
        }`}>
          {isAuthenticated ? 'Authenticated Session' : 'Read-Only Guest'}
        </span>
      </div>
    </div>
  );
};
