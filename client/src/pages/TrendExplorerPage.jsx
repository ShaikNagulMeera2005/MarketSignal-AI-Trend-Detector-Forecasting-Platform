import React, { useState, useEffect } from 'react';
import {
  TrendingUp,
  Search,
  RefreshCw,
  Layers,
  Download,
  GitCompare,
  X
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid
} from 'recharts';
import { TrendCard } from '../components/trends/TrendCard';
import { TrendDetailModal } from '../components/trends/TrendDetailModal';
import { TrendStatusBadge } from '../components/common/Badge';
import { trendsAPI } from '../services/api';
import { useNotification } from '../context/NotificationContext';

const STATUS_FILTERS = [
  { key: 'ALL', label: 'All Trends' },
  { key: 'NEW', label: 'Emerging (New)' },
  { key: 'STRENGTHENING', label: 'Strengthening' },
  { key: 'STABLE', label: 'Stable' },
  { key: 'DECLINING', label: 'Declining' },
  { key: 'FADING', label: 'Fading' }
];

const COMPARE_COLORS = ['#dc2626', '#2563eb', '#16a34a', '#d97706'];

export const TrendExplorerPage = () => {
  const { showError, showSuccess } = useNotification();

  const [trends, setTrends] = useState([]);
  const [loading, setLoading] = useState(true);

  const [activeStatus, setActiveStatus] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('score');
  const [sortOrder, setSortOrder] = useState('desc');

  const [selectedTrend, setSelectedTrend] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Compare & Forecast state
  const [compareIds, setCompareIds] = useState([]);
  const [compareResult, setCompareResult] = useState(null);
  const [comparing, setComparing] = useState(false);

  const fetchTrends = async () => {
    try {
      setLoading(true);
      const params = {
        status: activeStatus,
        category: categoryFilter,
        search: searchQuery,
        sortBy,
        order: sortOrder
      };
      const res = await trendsAPI.getAll(params);
      setTrends(res);
    } catch (err) {
      showError(err.message || 'Failed to fetch trends.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTrends();
  }, [activeStatus, categoryFilter, sortBy, sortOrder]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchTrends();
  };

  const handleTrendClick = async (trend) => {
    try {
      const full = await trendsAPI.getById(trend._id);
      setSelectedTrend(full);
      setIsModalOpen(true);
    } catch (e) {
      setSelectedTrend(trend);
      setIsModalOpen(true);
    }
  };

  const toggleCompare = (id, e) => {
    e.stopPropagation();
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 4) {
        showError('You can compare up to 4 trends at once.');
        return prev;
      }
      return [...prev, id];
    });
  };

  const runComparison = async () => {
    if (compareIds.length < 2) {
      showError('Select at least 2 trends to compare.');
      return;
    }
    setComparing(true);
    try {
      const res = await trendsAPI.compare(compareIds);
      setCompareResult(res);
      showSuccess('Multi-trend trajectory comparison & forecasts ready!');
    } catch (err) {
      showError(err.message || 'Comparison failed.');
    } finally {
      setComparing(false);
    }
  };

  const categories = ['ALL', ...new Set(trends.map((t) => t.category).filter(Boolean))];

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <TrendingUp className="w-6 h-6 text-red-600" />
            Trend Explorer, Comparison & Forecasts
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 font-medium">
            Explore real-time market themes, overlay Memento trajectories, inspect forecasts, and add team annotations
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          {compareIds.length >= 2 && (
            <button
              onClick={runComparison}
              disabled={comparing}
              className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-extrabold shadow-md shadow-red-500/25 flex items-center gap-1.5"
            >
              <GitCompare className="w-4 h-4" />
              <span>{comparing ? 'Comparing...' : `Compare (${compareIds.length})`}</span>
            </button>
          )}
          <a
            href={trendsAPI.exportCsvUrl()}
            download
            className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-red-950/60 bg-white dark:bg-[#180a0e] text-slate-700 dark:text-slate-200 hover:text-red-600 text-xs font-bold flex items-center gap-1.5"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </a>
          <button
            onClick={fetchTrends}
            className="p-2.5 rounded-xl border border-slate-200 dark:border-red-950/60 bg-white dark:bg-[#180a0e] text-slate-700 dark:text-slate-200 hover:text-red-600 transition-colors flex items-center gap-1.5 text-xs font-bold"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Multi-Trend Comparison & Forecast Panel */}
      {compareResult && (
        <div className="bg-white dark:bg-[#180a0e] border-2 border-red-400/60 dark:border-red-800 rounded-2xl p-6 shadow-md space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <GitCompare className="w-5 h-5 text-red-600" />
                Multi-Trend Trajectory Overlay & 30-Day Forecast
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">Comparing {compareResult.trends.length} selected trends using Memento historical data</p>
            </div>
            <button
              onClick={() => setCompareResult(null)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-red-600"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {compareResult.chartData.length > 0 && (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={compareResult.chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#fecaca" opacity={0.25} />
                  <XAxis dataKey="label" stroke="#94a3b8" fontSize={11} />
                  <YAxis stroke="#94a3b8" fontSize={11} domain={[0, 100]} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  {compareResult.trends.map((t, idx) => (
                    <Line
                      key={t.id}
                      type="monotone"
                      dataKey={t.name}
                      stroke={COMPARE_COLORS[idx % COMPARE_COLORS.length]}
                      strokeWidth={2.5}
                      dot={{ r: 3 }}
                      connectNulls
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-red-950/60 text-[11px] font-bold uppercase text-slate-400">
                  <th className="py-2 px-3">Trend</th>
                  <th className="py-2 px-3">Status</th>
                  <th className="py-2 px-3">Current Score</th>
                  <th className="py-2 px-3">Momentum</th>
                  <th className="py-2 px-3">7d Forecast</th>
                  <th className="py-2 px-3">30d Forecast</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-red-950/40">
                {compareResult.trends.map((t) => (
                  <tr key={t.id}>
                    <td className="py-2.5 px-3 font-bold text-slate-900 dark:text-white">{t.name}</td>
                    <td className="py-2.5 px-3"><TrendStatusBadge status={t.trendStatus} /></td>
                    <td className="py-2.5 px-3 font-mono font-bold text-red-600">{t.trendScore}/100</td>
                    <td className="py-2.5 px-3 capitalize font-medium">{t.forecast?.momentum?.replace(/_/g, ' ')}</td>
                    <td className="py-2.5 px-3 font-mono">{t.forecast?.projections?.[0]?.projectedScore}/100</td>
                    <td className="py-2.5 px-3 font-mono font-bold">{t.forecast?.projections?.[2]?.projectedScore}/100</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        {STATUS_FILTERS.map((f) => {
          const isActive = activeStatus === f.key;
          return (
            <button
              key={f.key}
              onClick={() => setActiveStatus(f.key)}
              className={`px-4 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap transition-all ${
                isActive
                  ? 'bg-red-600 text-white shadow-md shadow-red-500/25 border border-red-600'
                  : 'bg-white dark:bg-[#180a0e] border border-slate-200/90 dark:border-red-950/60 text-slate-700 dark:text-slate-300 hover:bg-red-50 hover:text-red-600'
              }`}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      {/* Search & Sort Controls */}
      <div className="bg-white dark:bg-[#180a0e] border border-slate-200/90 dark:border-red-950/60 rounded-2xl p-4 shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
        <form onSubmit={handleSearchSubmit} className="relative w-full md:w-96">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search trend topics, entities, or keywords..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 dark:border-red-950/60 bg-slate-50 dark:bg-red-950/20 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-red-500"
          />
        </form>

        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-slate-500 font-bold">Category:</span>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-red-950/60 bg-slate-50 dark:bg-red-950/20 text-xs font-bold text-slate-900 dark:text-white"
            >
              {categories.map((c) => (
                <option key={c} value={c}>{c === 'ALL' ? 'All Categories' : c}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-slate-500 font-bold">Sort By:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-red-950/60 bg-slate-50 dark:bg-red-950/20 text-xs font-bold text-slate-900 dark:text-white"
            >
              <option value="score">Highest Trend Score</option>
              <option value="signals">Most Signals Count</option>
              <option value="confidence">Confidence Score</option>
              <option value="recent">Recently Updated</option>
            </select>
          </div>
        </div>
      </div>

      {/* Trends Grid */}
      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center text-center">
          <RefreshCw className="w-8 h-8 text-red-600 animate-spin mb-3" />
          <p className="text-sm font-bold text-slate-600 dark:text-slate-400">
            Loading Real-Time Trends & Memento Memory...
          </p>
        </div>
      ) : trends.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {trends.map((trend) => {
            const isChecked = compareIds.includes(trend._id);
            return (
              <div key={trend._id} className="relative">
                <button
                  type="button"
                  onClick={(e) => toggleCompare(trend._id, e)}
                  className={`absolute top-3 right-3 z-10 px-2 py-1 rounded-lg text-[10px] font-extrabold border transition-colors ${
                    isChecked
                      ? 'bg-red-600 text-white border-red-600 shadow'
                      : 'bg-white/90 dark:bg-[#12070a]/90 text-slate-500 border-slate-200 dark:border-red-950 hover:text-red-600'
                  }`}
                >
                  {isChecked ? '✓ Comparing' : '+ Compare'}
                </button>
                <TrendCard trend={trend} onSelect={handleTrendClick} />
              </div>
            );
          })}
        </div>
      ) : (
        <div className="py-16 bg-white dark:bg-[#180a0e] border border-slate-200 dark:border-red-950/60 rounded-2xl text-center p-8">
          <Layers className="w-12 h-12 text-slate-400 mx-auto mb-3 opacity-60" />
          <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1">
            No trends found for this filter
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto mb-4">
            Try resetting your filter or launch a live scan to collect real-time signals.
          </p>
          <button
            onClick={() => {
              setActiveStatus('ALL');
              setCategoryFilter('ALL');
              setSearchQuery('');
            }}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-red-50 text-red-600 border border-red-200 hover:bg-red-100"
          >
            Clear Filters
          </button>
        </div>
      )}

      <TrendDetailModal
        trend={selectedTrend}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      />
    </div>
  );
};
