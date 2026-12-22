import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  Compass,
  Zap,
  CheckCircle2,
  Loader2,
  Plus,
  Trash2,
  Terminal,
  ArrowRight,
  Clock
} from 'lucide-react';
import { discoveryAPI } from '../services/api';
import { useNotification } from '../context/NotificationContext';

const PIPELINE_STEPS = [
  { step: 1, name: 'Target Sanitization', desc: 'Validating URLs and search scope' },
  { step: 2, name: 'Live Web, RSS, HN & GitHub Crawl', desc: 'Ingesting real-time articles & web feeds' },
  { step: 3, name: 'Content Structuring', desc: 'Extracting headlines, timestamps, and text' },
  { step: 4, name: 'Intelligence Ingestion', desc: 'Routing live corpus to LLM / NLP engine' },
  { step: 5, name: 'Signal & Entity Extraction', desc: 'Isolating entities, sentiment & themes' },
  { step: 6, name: 'Memento Historical Query', desc: 'Retrieving previous observation baselines' },
  { step: 7, name: 'Trajectory & Velocity Comparison', desc: 'Calculating mention deltas & direction' },
  { step: 8, name: 'AI Trend Synthesis', desc: 'Synthesizing evidence, opportunities & risks' },
  { step: 9, name: 'Persistence & Alerts', desc: 'Saving deduplicated signals, trends & alerts' },
  { step: 10, name: 'Dashboard Broadcast', desc: 'Live database & UI updated' }
];

const CATEGORIES = [
  'AI & Enterprise Automation',
  'Developer Tools',
  'E-Commerce & Retail',
  'Robotics & Hardware',
  'Data & Cloud Infrastructure',
  'Consumer Tech',
  'FinTech & Enterprise',
  'Cybersecurity & Trust'
];

export const DiscoverTrendsPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { showSuccess, showError } = useNotification();

  const [keyword, setKeyword] = useState('AI Agents & Autonomous Workflows');
  const [competitorUrls, setCompetitorUrls] = useState(['https://openai.com/news', 'https://www.anthropic.com/news']);
  const [publicationUrls, setPublicationUrls] = useState([
    'https://news.ycombinator.com',
    'https://techcrunch.com/category/artificial-intelligence/feed/',
    'https://venturebeat.com/category/ai/feed/',
    'https://github.com/trending'
  ]);
  const [selectedCategories, setSelectedCategories] = useState(['AI & Enterprise Automation', 'Developer Tools']);
  const [includeLiveSearch, setIncludeLiveSearch] = useState(true);

  const [newCompetitor, setNewCompetitor] = useState('');
  const [newPublication, setNewPublication] = useState('');

  const [scanId, setScanId] = useState(searchParams.get('scanId') || null);
  const [scanState, setScanState] = useState(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scanHistory, setScanHistory] = useState([]);

  const esRef = useRef(null);

  const fetchHistory = async () => {
    try {
      const hist = await discoveryAPI.getHistory(12);
      setScanHistory(hist);
    } catch (_) {}
  };

  useEffect(() => {
    fetchHistory();
    return () => {
      if (esRef.current) esRef.current.close();
    };
  }, []);

  useEffect(() => {
    if (!scanId) return;

    if (esRef.current) esRef.current.close();
    setIsScanning(true);

    const es = new EventSource(discoveryAPI.streamUrl(scanId));
    esRef.current = es;

    es.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data);
        if (payload.scan) {
          setScanState(payload.scan);
          if (payload.type === 'complete' || payload.scan.status === 'completed') {
            setIsScanning(false);
            es.close();
            fetchHistory();
            showSuccess('Real-time market scan completed!');
          } else if (payload.type === 'error' || payload.scan.status === 'failed') {
            setIsScanning(false);
            es.close();
            fetchHistory();
            showError(`Scan error: ${payload.scan.error || 'Pipeline halted'}`);
          }
        }
      } catch (_) {}
    };

    es.onerror = async () => {
      try {
        const res = await discoveryAPI.getScanStatus(scanId);
        setScanState(res);
        if (res.status === 'completed' || res.status === 'failed') {
          setIsScanning(false);
          es.close();
          fetchHistory();
        }
      } catch (_) {}
    };

    return () => {
      es.close();
    };
  }, [scanId]);

  const handleStartScan = async (e) => {
    e.preventDefault();
    const allUrls = [...competitorUrls, ...publicationUrls].filter(Boolean);

    if (allUrls.length === 0 && !includeLiveSearch) {
      showError('Please add at least one URL or enable Live Web Search.');
      return;
    }

    try {
      setIsScanning(true);
      setScanState(null);
      const res = await discoveryAPI.startScan({
        keyword,
        urls: allUrls,
        categories: selectedCategories,
        includeLiveSearch
      });
      setScanId(res.scanId);
      showSuccess('Live SSE scan stream connected!');
    } catch (err) {
      setIsScanning(false);
      showError(err.message || 'Failed to start scan.');
    }
  };

  const toggleCategory = (cat) => {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      <div className="relative overflow-hidden p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-red-600 via-rose-600 to-red-700 text-white shadow-xl shadow-red-500/20">
        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-white text-xs font-bold mb-3 border border-white/30">
            <Compass className="w-4 h-4" />
            <span>Real-Time SSE 10-Step Discovery Pipeline</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight mb-2">
            Collect Live Market Signals & Detect Emerging Trends
          </h2>
          <p className="text-sm text-red-100 leading-relaxed font-medium">
            Streams real-time news, RSS feeds, Hacker News, GitHub, and Firecrawl scrapes over Server-Sent Events (SSE), then compares against Memento memory to classify live trajectory.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-6">
          <form onSubmit={handleStartScan} className="bg-white dark:bg-[#180a0e] border border-slate-200/90 dark:border-red-950/60 rounded-2xl p-6 shadow-sm space-y-5">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2 border-b border-slate-100 dark:border-red-950/60 pb-3">
              <Zap className="w-4 h-4 text-red-600" />
              Live Scan Configuration & Feeds
            </h3>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                Target Keyword or Industry Topic
              </label>
              <input
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="e.g. AI Agents, Small Language Models, Humanoid Robotics"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-red-950/60 bg-slate-50 dark:bg-red-950/20 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-red-500"
                required
              />
              <div className="flex flex-wrap gap-1.5 mt-2">
                {['AI Agents', 'Small Language Models', 'Agentic Commerce', 'Humanoid Robotics', 'MCP Protocol'].map((kw) => (
                  <button
                    type="button"
                    key={kw}
                    onClick={() => setKeyword(kw)}
                    className="px-2.5 py-0.5 rounded text-[11px] font-bold bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 hover:bg-red-100 border border-red-200 dark:border-red-900/40"
                  >
                    + {kw}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex items-center gap-2.5 p-3 rounded-xl bg-red-50/50 dark:bg-red-950/20 border border-red-200/70 dark:border-red-900/40 text-xs font-bold text-slate-800 dark:text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={includeLiveSearch}
                onChange={(e) => setIncludeLiveSearch(e.target.checked)}
                className="rounded text-red-600 focus:ring-red-500"
              />
              <span>Include Real-Time Global Search (Google News RSS + Hacker News API + GitHub Trending API)</span>
            </label>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                Competitor Announcement URLs
              </label>
              <div className="flex gap-2 mb-2">
                <input
                  type="url"
                  value={newCompetitor}
                  onChange={(e) => setNewCompetitor(e.target.value)}
                  placeholder="https://competitor.com/news"
                  className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-red-950/60 bg-slate-50 dark:bg-red-950/20 text-xs text-slate-900 dark:text-white"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (newCompetitor && newCompetitor.startsWith('http')) {
                      setCompetitorUrls([...competitorUrls, newCompetitor]);
                      setNewCompetitor('');
                    }
                  }}
                  className="px-3 py-2 rounded-xl bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-900 text-xs font-bold flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Add
                </button>
              </div>
              <div className="space-y-1.5 max-h-24 overflow-y-auto">
                {competitorUrls.map((u, i) => (
                  <div key={i} className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-red-950/20 border border-slate-200 dark:border-red-950/40 text-xs">
                    <span className="truncate text-slate-700 dark:text-slate-300">{u}</span>
                    <button type="button" onClick={() => setCompetitorUrls(competitorUrls.filter((_, idx) => idx !== i))} className="text-slate-400 hover:text-red-600 p-1">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                Live Publication, RSS & Forum URLs
              </label>
              <div className="flex gap-2 mb-2">
                <input
                  type="url"
                  value={newPublication}
                  onChange={(e) => setNewPublication(e.target.value)}
                  placeholder="https://techcrunch.com/feed/"
                  className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-red-950/60 bg-slate-50 dark:bg-red-950/20 text-xs text-slate-900 dark:text-white"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (newPublication && newPublication.startsWith('http')) {
                      setPublicationUrls([...publicationUrls, newPublication]);
                      setNewPublication('');
                    }
                  }}
                  className="px-3 py-2 rounded-xl bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-900 text-xs font-bold flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Add
                </button>
              </div>
              <div className="space-y-1.5 max-h-28 overflow-y-auto">
                {publicationUrls.map((u, i) => (
                  <div key={i} className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-red-950/20 border border-slate-200 dark:border-red-950/40 text-xs">
                    <span className="truncate text-slate-700 dark:text-slate-300">{u}</span>
                    <button type="button" onClick={() => setPublicationUrls(publicationUrls.filter((_, idx) => idx !== i))} className="text-slate-400 hover:text-red-600 p-1">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                Categories to Monitor
              </label>
              <div className="flex flex-wrap gap-2">
                {CATEGORIES.map((cat) => {
                  const isSelected = selectedCategories.includes(cat);
                  return (
                    <button
                      type="button"
                      key={cat}
                      onClick={() => toggleCategory(cat)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                        isSelected
                          ? 'bg-red-600 text-white shadow-md shadow-red-500/20 border border-red-600'
                          : 'bg-slate-100 dark:bg-red-950/30 text-slate-700 dark:text-slate-300 hover:bg-red-50 border border-slate-200 dark:border-red-950/40'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="submit"
              disabled={isScanning}
              className="w-full py-3.5 px-4 rounded-xl font-extrabold text-white bg-gradient-to-r from-red-600 via-rose-600 to-red-700 hover:from-red-500 hover:to-rose-500 shadow-lg shadow-red-500/30 active:scale-[0.99] transition-all flex items-center justify-center gap-2 disabled:opacity-50 text-sm"
            >
              {isScanning ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Streaming Live 10-Step Pipeline...</span>
                </>
              ) : (
                <>
                  <Zap className="w-5 h-5" />
                  <span>Start Real-Time Market Scan</span>
                </>
              )}
            </button>
          </form>
        </div>

        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white dark:bg-[#180a0e] border border-slate-200/90 dark:border-red-950/60 rounded-2xl p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Terminal className="w-4 h-4 text-red-600" />
                Live SSE Pipeline Stream
              </h3>
              {scanState && (
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                  scanState.status === 'completed'
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 border border-emerald-500/30'
                    : scanState.status === 'failed'
                    ? 'bg-red-50 dark:bg-red-950/40 text-red-600 border border-red-500/30'
                    : 'bg-red-50 dark:bg-red-950/40 text-red-600 border border-red-500/30 animate-pulse'
                }`}>
                  {scanState.status?.toUpperCase()}
                </span>
              )}
            </div>

            <div className="mb-6">
              <div className="flex justify-between text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                <span className="truncate pr-2">{scanState?.stepName || 'Ready to start live scan'}</span>
                <span className="font-mono text-red-600 dark:text-red-400">{scanState?.progress || 0}%</span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-red-950/40 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-red-600 to-rose-500 rounded-full transition-all duration-300 ease-out"
                  style={{ width: `${scanState?.progress || 0}%` }}
                />
              </div>
            </div>

            <div className="space-y-2.5 max-h-[320px] overflow-y-auto pr-1">
              {PIPELINE_STEPS.map((s) => {
                const currentStepNum = scanState?.currentStep || 0;
                const isCompleted = currentStepNum > s.step || scanState?.status === 'completed';
                const isCurrent = currentStepNum === s.step && scanState?.status === 'in_progress';

                return (
                  <div
                    key={s.step}
                    className={`p-2.5 rounded-xl border transition-all flex items-start gap-3 text-xs ${
                      isCompleted
                        ? 'bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-900/40 text-emerald-700 dark:text-emerald-300'
                        : isCurrent
                        ? 'bg-red-50 dark:bg-red-950/40 border-red-300 dark:border-red-800 text-red-600 dark:text-red-400'
                        : 'bg-slate-50/50 dark:bg-red-950/10 border-slate-200 dark:border-red-950/30 text-slate-400'
                    }`}
                  >
                    <div className="mt-0.5 flex-shrink-0">
                      {isCompleted ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      ) : isCurrent ? (
                        <Loader2 className="w-4 h-4 text-red-600 animate-spin" />
                      ) : (
                        <div className="w-4 h-4 rounded-full border border-slate-400 flex items-center justify-center text-[10px] font-mono">
                          {s.step}
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-bold flex items-center justify-between">
                        <span>Step {s.step}: {s.name}</span>
                        {isCompleted && <span className="text-[10px]">DONE</span>}
                      </div>
                      <p className="text-[11px] opacity-80 mt-0.5">{s.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-5 pt-4 border-t border-slate-100 dark:border-red-950/60">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-2">
                Real-Time Execution Logs (SSE)
              </span>
              <div className="h-36 rounded-xl bg-slate-950 p-3 font-mono text-[11px] text-slate-300 overflow-y-auto space-y-1 border border-slate-800">
                {scanState?.logs && scanState.logs.length > 0 ? (
                  scanState.logs.map((log, i) => (
                    <div key={i} className="text-red-400/90 leading-tight">{log}</div>
                  ))
                ) : (
                  <div className="text-slate-500 italic">Terminal ready for live SSE stream...</div>
                )}
              </div>
            </div>

            {scanState?.status === 'completed' && (
              <div className="mt-5 p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold text-red-600 dark:text-red-400">Live Scan Complete!</h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {scanState.results?.totalTrends || 0} trends • {scanState.results?.totalSignals || 0} signals
                  </p>
                </div>
                <button
                  onClick={() => navigate('/explorer')}
                  className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold flex items-center gap-1"
                >
                  Inspect Trends <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Persistent Scan History */}
      <div className="bg-white dark:bg-[#180a0e] border border-slate-200/90 dark:border-red-950/60 rounded-2xl p-6 shadow-sm">
        <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2 mb-4">
          <Clock className="w-5 h-5 text-red-600" />
          Persisted Live Scan History
        </h3>
        {scanHistory.length === 0 ? (
          <p className="text-xs text-slate-400">No scan history recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-red-950/60 text-[11px] font-bold uppercase text-slate-400">
                  <th className="py-2.5 px-3">Keyword Focus</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Results</th>
                  <th className="py-2.5 px-3">Started</th>
                  <th className="py-2.5 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-red-950/40">
                {scanHistory.map((h) => (
                  <tr key={h.scanId} className="hover:bg-red-50/30 dark:hover:bg-red-950/20">
                    <td className="py-2.5 px-3 font-bold text-slate-900 dark:text-white">{h.keyword}</td>
                    <td className="py-2.5 px-3">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        h.status === 'completed' ? 'bg-emerald-50 text-emerald-700' : h.status === 'failed' ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-700'
                      }`}>
                        {h.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-slate-500">
                      {h.results?.totalTrends ?? 0} trends / {h.results?.totalSignals ?? 0} signals
                    </td>
                    <td className="py-2.5 px-3 text-slate-400">
                      {new Date(h.startedAt).toLocaleString()}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <button
                        onClick={() => setScanId(h.scanId)}
                        className="text-red-600 font-bold hover:underline"
                      >
                        View Logs
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
