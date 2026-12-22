import React, { useState, useEffect } from 'react';
import {
  Activity,
  Search,
  Download,
  ExternalLink,
  RefreshCw,
  Tag,
  Building2,
  Calendar
} from 'lucide-react';
import { signalsAPI } from '../services/api';
import { SentimentBadge } from '../components/common/Badge';
import { useNotification } from '../context/NotificationContext';

export const SignalsExplorerPage = () => {
  const { showError } = useNotification();

  const [signals, setSignals] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [sentiment, setSentiment] = useState('ALL');
  const [category, setCategory] = useState('ALL');
  const [entity, setEntity] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const fetchSignals = async () => {
    try {
      setLoading(true);
      const res = await signalsAPI.getAll({
        search,
        sentiment,
        category,
        entity,
        startDate,
        endDate,
        limit: 150
      });
      setSignals(res);
    } catch (err) {
      showError(err.message || 'Failed to retrieve signals.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSignals();
  }, [sentiment, category, startDate, endDate]);

  const handleSubmit = (e) => {
    e.preventDefault();
    fetchSignals();
  };

  const categories = ['ALL', ...new Set(signals.map(s => s.category).filter(Boolean))];
  const posCount = signals.filter(s => s.sentiment === 'positive').length;
  const neuCount = signals.filter(s => s.sentiment === 'neutral').length;
  const negCount = signals.filter(s => s.sentiment === 'negative').length;

  const csvUrl = signalsAPI.exportCsvUrl({ search, sentiment, category, entity, startDate, endDate });

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <Activity className="w-6 h-6 text-red-600" />
            Live Signals & Entity Explorer
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 font-medium">
            Search real-time web signals by keywords, extracted entities, sentiment polarity, and date range
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <button
            onClick={fetchSignals}
            className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-red-950/60 bg-white dark:bg-[#180a0e] text-xs font-bold text-slate-700 dark:text-slate-200 hover:text-red-600 flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
          <a
            href={csvUrl}
            download
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 text-white text-xs font-extrabold shadow-md shadow-red-500/20 flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </a>
        </div>
      </div>

      {/* Sentiment Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-2xl bg-white dark:bg-[#180a0e] border border-slate-200/90 dark:border-red-950/60">
          <span className="text-[10px] uppercase font-bold text-slate-400">Matching Signals</span>
          <div className="text-xl font-extrabold text-slate-900 dark:text-white">{signals.length}</div>
        </div>
        <div className="p-3.5 rounded-2xl bg-white dark:bg-[#180a0e] border border-emerald-200/80 dark:border-emerald-900/40">
          <span className="text-[10px] uppercase font-bold text-emerald-600">Positive Sentiment</span>
          <div className="text-xl font-extrabold text-emerald-600">{posCount}</div>
        </div>
        <div className="p-3.5 rounded-2xl bg-white dark:bg-[#180a0e] border border-slate-200/90 dark:border-red-950/60">
          <span className="text-[10px] uppercase font-bold text-slate-500">Neutral Sentiment</span>
          <div className="text-xl font-extrabold text-slate-700 dark:text-slate-300">{neuCount}</div>
        </div>
        <div className="p-3.5 rounded-2xl bg-white dark:bg-[#180a0e] border border-red-200/80 dark:border-red-900/40">
          <span className="text-[10px] uppercase font-bold text-red-600">Negative / Risk</span>
          <div className="text-xl font-extrabold text-red-600">{negCount}</div>
        </div>
      </div>

      {/* Filters Bar */}
      <form onSubmit={handleSubmit} className="bg-white dark:bg-[#180a0e] border border-slate-200/90 dark:border-red-950/60 rounded-2xl p-4 shadow-sm grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
        <div className="md:col-span-4 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search headlines, content, keywords..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-red-950/60 bg-slate-50 dark:bg-red-950/20 text-xs text-slate-900 dark:text-white"
          />
        </div>

        <div className="md:col-span-2 relative">
          <Building2 className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={entity}
            onChange={(e) => setEntity(e.target.value)}
            placeholder="Entity (e.g. OpenAI)"
            className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 dark:border-red-950/60 bg-slate-50 dark:bg-red-950/20 text-xs text-slate-900 dark:text-white"
          />
        </div>

        <select
          value={sentiment}
          onChange={(e) => setSentiment(e.target.value)}
          className="md:col-span-2 px-3 py-2 rounded-xl border border-slate-200 dark:border-red-950/60 bg-slate-50 dark:bg-red-950/20 text-xs font-bold text-slate-900 dark:text-white"
        >
          <option value="ALL">All Sentiment</option>
          <option value="positive">Positive</option>
          <option value="neutral">Neutral</option>
          <option value="negative">Negative</option>
        </select>

        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="md:col-span-2 px-3 py-2 rounded-xl border border-slate-200 dark:border-red-950/60 bg-slate-50 dark:bg-red-950/20 text-xs font-bold text-slate-900 dark:text-white"
        >
          {categories.map((c) => (
            <option key={c} value={c}>{c === 'ALL' ? 'All Categories' : c}</option>
          ))}
        </select>

        <button
          type="submit"
          className="md:col-span-2 py-2 px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-extrabold"
        >
          Apply Filters
        </button>

        <div className="md:col-span-12 flex flex-wrap items-center gap-3 pt-1 text-xs">
          <span className="text-slate-500 font-bold flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5 text-red-600" /> Date Window:
          </span>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-red-950/60 bg-slate-50 dark:bg-red-950/20 text-xs"
          />
          <span className="text-slate-400">to</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-red-950/60 bg-slate-50 dark:bg-red-950/20 text-xs"
          />
          {(startDate || endDate || entity || search || sentiment !== 'ALL' || category !== 'ALL') && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setEntity('');
                setSentiment('ALL');
                setCategory('ALL');
                setStartDate('');
                setEndDate('');
              }}
              className="text-red-600 font-bold hover:underline"
            >
              Reset Filters
            </button>
          )}
        </div>
      </form>

      {/* Signals List */}
      {loading ? (
        <div className="py-12 text-center text-xs text-slate-400">Loading live market signals...</div>
      ) : signals.length === 0 ? (
        <div className="py-16 text-center bg-white dark:bg-[#180a0e] rounded-2xl border border-slate-200 dark:border-red-950/60 text-xs text-slate-500">
          No signals matched your filters. Run a Live Scan or ask the AI Agent to gather fresh market feeds.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {signals.map((sig) => (
            <div
              key={sig._id}
              className="bg-white dark:bg-[#180a0e] border border-slate-200/90 dark:border-red-950/60 rounded-2xl p-5 shadow-sm flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="px-2 py-0.5 rounded bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 text-[10px] font-bold">
                    {sig.category}
                  </span>
                  <div className="flex items-center gap-2">
                    <SentimentBadge sentiment={sig.sentiment} />
                    <span className="text-[10px] font-mono text-slate-400">
                      {sig.confidence || 80}% conf
                    </span>
                  </div>
                </div>

                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white mb-1.5">
                  {sig.title}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-3">
                  {sig.content}
                </p>

                {((sig.entities && sig.entities.length > 0) || (sig.keywords && sig.keywords.length > 0)) && (
                  <div className="flex flex-wrap gap-1.5 mt-3">
                    {(sig.entities || []).slice(0, 3).map((ent, i) => (
                      <span key={`e-${i}`} className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[10px] font-bold">
                        {ent}
                      </span>
                    ))}
                    {(sig.keywords || []).slice(0, 3).map((kw, i) => (
                      <span key={`k-${i}`} className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md bg-red-50/70 dark:bg-red-950/30 text-red-600 dark:text-red-300 text-[10px]">
                        <Tag className="w-2.5 h-2.5" /> {kw}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-red-950/50 flex items-center justify-between text-[11px]">
                <span className="text-slate-400">
                  {sig.sourceName} • {new Date(sig.publishedAt || sig.detectedAt).toLocaleString()}
                </span>
                <a
                  href={sig.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-red-600 font-bold inline-flex items-center gap-1 hover:underline"
                >
                  Open Source <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
