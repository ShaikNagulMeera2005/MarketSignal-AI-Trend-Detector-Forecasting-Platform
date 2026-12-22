import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid
} from 'recharts';
import {
  Radio,
  Sparkles,
  TrendingUp,
  TrendingDown,
  Globe,
  Calendar,
  ExternalLink,
  ArrowRight,
  Flame,
  Zap,
  RefreshCw,
  Clock
} from 'lucide-react';
import { StatCard } from '../components/common/StatCard';
import { TrendStatusBadge, SentimentBadge } from '../components/common/Badge';
import { TrendDetailModal } from '../components/trends/TrendDetailModal';
import { dashboardAPI, trendsAPI } from '../services/api';
import { useNotification } from '../context/NotificationContext';

export const DashboardPage = () => {
  const navigate = useNavigate();
  const { showError } = useNotification();

  const [stats, setStats] = useState(null);
  const [charts, setCharts] = useState(null);
  const [recentSignals, setRecentSignals] = useState([]);
  const [loading, setLoading] = useState(true);

  // Selected trend for modal
  const [selectedTrend, setSelectedTrend] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const [statsRes, chartsRes, signalsRes] = await Promise.all([
        dashboardAPI.getStats(),
        dashboardAPI.getCharts(),
        dashboardAPI.getRecentSignals(8)
      ]);
      setStats(statsRes);
      setCharts(chartsRes);
      setRecentSignals(signalsRes);
    } catch (err) {
      showError(err.message || 'Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleOpenTrendDetail = async (topicItem) => {
    try {
      if (topicItem.id) {
        const fullTrend = await trendsAPI.getById(topicItem.id);
        setSelectedTrend(fullTrend);
        setIsModalOpen(true);
      }
    } catch (e) {
      showError('Could not load trend details.');
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return 'Just now';
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Red & White Palette for charts
  const RED_PALETTE = ['#dc2626', '#ef4444', '#f43f5e', '#b91c1c', '#e11d48', '#991b1b'];

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Overview Metric Cards (Requirement 4.1 - 4.6) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {/* 1. Total Signals Collected */}
        <StatCard
          title="Total Signals"
          value={loading ? '...' : stats?.totalSignals ?? 0}
          subtitle="Live extracted signals"
          icon={Radio}
          badgeColor="red"
          trend="Live"
          trendType="up"
        />

        {/* 2. Emerging Trends */}
        <StatCard
          title="Emerging Trends"
          value={loading ? '...' : stats?.emergingTrends ?? 0}
          subtitle="Newly detected vectors"
          icon={Sparkles}
          badgeColor="rose"
          trend="New"
          trendType="up"
        />

        {/* 3. Strengthening Trends */}
        <StatCard
          title="Strengthening"
          value={loading ? '...' : stats?.strengtheningTrends ?? 0}
          subtitle="Rising mention velocity"
          icon={TrendingUp}
          badgeColor="red"
          trend={`${stats?.totalTrends ?? 0} tracked`}
          trendType="up"
        />

        {/* 4. Declining Trends */}
        <StatCard
          title="Declining / Fading"
          value={loading ? '...' : stats?.decliningTrends ?? 0}
          subtitle="Softening market velocity"
          icon={TrendingDown}
          badgeColor="slate"
          trend={`${stats?.stableTrends ?? 0} stable`}
          trendType="neutral"
        />

        {/* 5. Sources Monitored */}
        <StatCard
          title="Sources Monitored"
          value={loading ? '...' : stats?.sourcesMonitored ?? 0}
          subtitle="Active web feeds & URLs"
          icon={Globe}
          badgeColor="rose"
          trend="Live"
          trendType="neutral"
        />

        {/* 6. Last Analysis Date */}
        <StatCard
          title="Last Analysis"
          value={loading ? '...' : stats?.lastAnalysisDate ? new Date(stats.lastAnalysisDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : 'Today'}
          subtitle={loading ? '...' : stats?.lastAnalysisDate ? new Date(stats.lastAnalysisDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Real-time'}
          icon={Clock}
          badgeColor="red"
          trend="Synced"
          trendType="neutral"
        />
      </div>

      {/* Visualizations Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Trend Growth Over Time (Area/Line chart in Red) - 8 cols */}
        <div className="lg:col-span-8 bg-white dark:bg-[#180a0e] border border-slate-200/90 dark:border-red-950/60 rounded-2xl p-6 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
            <div>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-red-600" />
                Trend Growth Over Time
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-medium">
                Observed signal frequency and velocity trajectories across scanning cycles
              </p>
            </div>
            <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900/60 self-start sm:self-auto">
              Memento Historical Tracking
            </span>
          </div>

          <div className="h-72 w-full">
            {charts?.growthOverTime ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={charts.growthOverTime} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="growthGradientRed" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#dc2626" stopOpacity={0.45} />
                      <stop offset="95%" stopColor="#dc2626" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#fecaca" opacity={0.25} />
                  <XAxis dataKey="date" stroke="#94a3b8" fontSize={12} tickLine={false} />
                  <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      borderColor: '#fca5a5',
                      borderRadius: '12px',
                      color: '#991b1b',
                      fontSize: '12px',
                      boxShadow: '0 10px 15px -3px rgba(220, 38, 38, 0.1)'
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="mentions"
                    stroke="#dc2626"
                    strokeWidth={3}
                    fillOpacity={1}
                    fill="url(#growthGradientRed)"
                    name="Signal Mentions"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                Loading Growth Timeline...
              </div>
            )}
          </div>
        </div>

        {/* Emerging vs Declining Trends (Bar chart) - 4 cols */}
        <div className="lg:col-span-4 bg-white dark:bg-[#180a0e] border border-slate-200/90 dark:border-red-950/60 rounded-2xl p-6 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2 mb-1">
              <Flame className="w-5 h-5 text-red-600" />
              Trend Velocity Distribution
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4 font-medium">
              Emerging vs Strengthening vs Declining status
            </p>
          </div>

          <div className="h-56 w-full">
            {charts?.statusComparison ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.statusComparison} layout="vertical" margin={{ top: 0, right: 20, left: 20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#fecaca" opacity={0.2} horizontal={false} />
                  <XAxis type="number" stroke="#94a3b8" fontSize={11} tickLine={false} />
                  <YAxis dataKey="name" type="category" stroke="#94a3b8" fontSize={11} tickLine={false} width={80} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      borderColor: '#fca5a5',
                      borderRadius: '12px',
                      color: '#991b1b',
                      fontSize: '12px'
                    }}
                  />
                  <Bar dataKey="count" radius={[0, 6, 6, 0]}>
                    <Cell fill="#dc2626" />
                    <Cell fill="#ef4444" />
                    <Cell fill="#94a3b8" />
                    <Cell fill="#d97706" />
                    <Cell fill="#64748b" />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : null}
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-red-950/60 flex justify-between text-[11px] text-slate-500">
            <span>Evaluated by Memento Memory</span>
            <span className="font-bold text-red-600 dark:text-red-400">High Confidence</span>
          </div>
        </div>
      </div>

      {/* Second Row: Category Pie + Top Trending Topics Ranked List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Trend Category Distribution (Pie Chart) - 4 cols */}
        <div className="lg:col-span-4 bg-white dark:bg-[#180a0e] border border-slate-200/90 dark:border-red-950/60 rounded-2xl p-6 shadow-sm">
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2 mb-1">
            <Radio className="w-5 h-5 text-red-600" />
            Category Distribution
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4 font-medium">
            Domain breakdown of detected market vectors
          </p>

          <div className="h-56 w-full">
            {charts?.categoryDistribution ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={charts.categoryDistribution}
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {charts.categoryDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={RED_PALETTE[index % RED_PALETTE.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      borderColor: '#fca5a5',
                      borderRadius: '12px',
                      color: '#991b1b',
                      fontSize: '12px'
                    }}
                  />
                  <Legend
                    verticalAlign="bottom"
                    iconSize={8}
                    wrapperStyle={{ fontSize: '11px', color: '#64748b' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : null}
          </div>
        </div>

        {/* Top Trending Topics (Ranked List) - 8 cols */}
        <div className="lg:col-span-8 bg-white dark:bg-[#180a0e] border border-slate-200/90 dark:border-red-950/60 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <Flame className="w-5 h-5 text-red-600" />
                Top Trending Market Topics
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-medium">
                Ranked by multi-source market score and acceleration velocity
              </p>
            </div>
            <button
              onClick={() => navigate('/explorer')}
              className="text-xs font-bold text-red-600 hover:text-red-700 flex items-center gap-1"
            >
              View All Trends <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-3">
            {(charts?.topTrendingTopics || []).map((topic) => (
              <div
                key={topic.id || topic.rank}
                onClick={() => handleOpenTrendDetail(topic)}
                className="group flex items-center justify-between p-3.5 rounded-xl bg-slate-50/70 dark:bg-red-950/20 border border-slate-200/80 dark:border-red-950/40 hover:border-red-400 hover:bg-red-50/40 dark:hover:bg-red-950/40 transition-all cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-6 h-6 rounded-lg bg-red-100 dark:bg-red-950 text-red-700 dark:text-red-300 font-mono font-bold text-xs flex items-center justify-center flex-shrink-0">
                    {topic.rank}
                  </span>
                  <div className="truncate">
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-red-600 dark:group-hover:text-red-400 transition-colors truncate">
                      {topic.name}
                    </h4>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                      {topic.category} • {topic.signalCount} signals
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3 flex-shrink-0">
                  <TrendStatusBadge status={topic.trendStatus} />
                  <div className="text-right hidden sm:block">
                    <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                      {topic.trendScore}
                      <span className="text-[10px] text-slate-400 font-normal">/100</span>
                    </div>
                    <div className="text-[10px] text-slate-400 font-medium">
                      {topic.confidenceScore}% conf
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-red-600 group-hover:translate-x-0.5 transition-all" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Market Signals Section */}
      <div className="bg-white dark:bg-[#180a0e] border border-slate-200/90 dark:border-red-950/60 rounded-2xl p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
          <div>
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <Radio className="w-5 h-5 text-red-600" />
              Recent Market Signals
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-medium">
              Live extracted signal snippets from industry publications, competitor announcements & forums
            </p>
          </div>
          <div className="flex items-center gap-2 self-start sm:self-auto">
            <button
              onClick={() => navigate('/signals')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border border-slate-200 dark:border-red-950/60 text-slate-700 dark:text-slate-200 hover:text-red-600 transition-colors"
            >
              View Signals Explorer <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => navigate('/discover')}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900/60 hover:bg-red-100 transition-colors"
            >
              <Zap className="w-3.5 h-3.5" />
              Discover New Signals
            </button>
          </div>
        </div>

        {/* Signals Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-red-950/60 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                <th className="py-3 px-3">Topic / Headline</th>
                <th className="py-3 px-3">Source</th>
                <th className="py-3 px-3">Category</th>
                <th className="py-3 px-3">Detection Date</th>
                <th className="py-3 px-3">AI Summary</th>
                <th className="py-3 px-3 text-right">Trend Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-red-950/40 text-xs">
              {recentSignals.map((sig) => (
                <tr
                  key={sig.id}
                  className="hover:bg-red-50/40 dark:hover:bg-red-950/20 transition-colors"
                >
                  {/* Topic / Headline */}
                  <td className="py-3.5 px-3 font-bold text-slate-900 dark:text-slate-100 max-w-xs">
                    <div className="flex items-center gap-2">
                      <span className="truncate" title={sig.topic}>
                        {sig.topic}
                      </span>
                      <SentimentBadge sentiment={sig.sentiment} />
                    </div>
                  </td>

                  {/* Source */}
                  <td className="py-3.5 px-3 text-slate-600 dark:text-slate-300">
                    <a
                      href={sig.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-red-600 hover:text-red-700 font-bold"
                    >
                      <span className="truncate max-w-[120px]">{sig.source}</span>
                      <ExternalLink className="w-3 h-3 flex-shrink-0" />
                    </a>
                  </td>

                  {/* Category */}
                  <td className="py-3.5 px-3">
                    <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 text-[11px] font-medium">
                      {sig.category}
                    </span>
                  </td>

                  {/* Detection Date */}
                  <td className="py-3.5 px-3 text-slate-500 dark:text-slate-400 whitespace-nowrap font-medium">
                    {formatDate(sig.detectedAt)}
                  </td>

                  {/* AI Summary */}
                  <td className="py-3.5 px-3 text-slate-600 dark:text-slate-400 max-w-sm truncate font-normal" title={sig.summary}>
                    {sig.summary}
                  </td>

                  {/* Trend Status */}
                  <td className="py-3.5 px-3 text-right whitespace-nowrap">
                    <TrendStatusBadge status={sig.trendStatus} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detailed Modal */}
      <TrendDetailModal
        trend={selectedTrend}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      />
    </div>
  );
};
