import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Sparkles,
  FileText,
  TrendingUp,
  Flame,
  Users,
  Building2,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  RefreshCw,
  Zap
} from 'lucide-react';
import { TrendStatusBadge } from '../components/common/Badge';
import { reportsAPI } from '../services/api';
import { useNotification } from '../context/NotificationContext';

export const MarketInsightsPage = () => {
  const navigate = useNavigate();
  const { showSuccess, showError } = useNotification();

  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  const fetchInsights = async () => {
    try {
      setLoading(true);
      const res = await reportsAPI.getInsights();
      setInsights(res);
    } catch (err) {
      showError(err.message || 'Failed to load market insights.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInsights();
  }, []);

  const handleGenerateReport = async () => {
    setGenerating(true);
    try {
      const res = await reportsAPI.generate();
      showSuccess('AI Market Intelligence Report generated & saved!');
      navigate(`/reports?reportId=${res.report._id}`);
    } catch (err) {
      showError(err.message || 'Failed to generate report.');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Header Banner & CTA Button */}
      <div className="relative overflow-hidden p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-red-600 via-rose-600 to-red-700 text-white shadow-xl shadow-red-500/20 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-white text-xs font-bold mb-3 border border-white/30">
            <Sparkles className="w-4 h-4" />
            <span>AI Strategic Intelligence Synthesizer</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight mb-2">
            Macro Market Insights & Strategic Vectors
          </h2>
          <p className="text-sm text-red-100 leading-relaxed font-medium">
            Consolidated intelligence synthesized from collected market signals, competitor moves, and Memento historical observations.
          </p>
        </div>

        {/* Generate AI Market Report Button (White & Red Pill) */}
        <button
          onClick={handleGenerateReport}
          disabled={generating}
          className="px-6 py-3.5 rounded-2xl bg-white hover:bg-slate-100 text-red-600 font-extrabold text-sm shadow-xl shadow-red-950/20 active:scale-95 transition-all flex items-center justify-center gap-2.5 flex-shrink-0 disabled:opacity-50"
        >
          {generating ? (
            <>
              <RefreshCw className="w-5 h-5 animate-spin text-red-600" />
              <span>Generating AI Market Report...</span>
            </>
          ) : (
            <>
              <FileText className="w-5 h-5 text-red-600" />
              <span>Generate AI Market Report</span>
            </>
          )}
        </button>
      </div>

      {/* 1. Top 5 Emerging Trends Section */}
      <div className="bg-white dark:bg-[#180a0e] border border-slate-200/90 dark:border-red-950/60 rounded-2xl p-6 shadow-sm">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-red-600" />
              Top 5 Emerging & Strengthening Trends
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-medium">
              Ranked highest by velocity and strategic disruption potential
            </p>
          </div>
          <button
            onClick={() => navigate('/explorer')}
            className="text-xs font-bold text-red-600 hover:text-red-700 flex items-center gap-1"
          >
            Explore All <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {(insights?.top5Emerging || []).map((t, idx) => (
            <div
              key={t._id || idx}
              onClick={() => navigate('/explorer')}
              className="p-4 rounded-xl bg-slate-50/70 dark:bg-red-950/20 border border-slate-200 dark:border-red-950/40 hover:border-red-400 transition-all cursor-pointer flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 truncate">
                    {t.category}
                  </span>
                  <TrendStatusBadge status={t.trendStatus} />
                </div>
                <h4 className="text-sm font-extrabold text-slate-900 dark:text-white mb-2 line-clamp-2">
                  {t.name}
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-3 leading-relaxed mb-3 font-normal">
                  {t.aiSummary || t.description}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-red-950/40 flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>Score: <span className="text-red-600 font-extrabold">{t.trendScore}/100</span></span>
                <span className="text-red-600 font-bold flex items-center gap-1">
                  Inspect <ArrowRight className="w-3 h-3" />
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 2. Fast-Growing Market Topics & Consumer Interest Patterns */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Fast-Growing Topics */}
        <div className="bg-white dark:bg-[#180a0e] border border-slate-200/90 dark:border-red-950/60 rounded-2xl p-6 shadow-sm">
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2 mb-1">
            <Flame className="w-5 h-5 text-red-600" />
            Fast-Growing Market Topics & Velocity
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4 font-medium">
            Topics showing statistically significant upward mention momentum
          </p>

          <div className="space-y-3">
            {(insights?.fastGrowing || []).map((topic, i) => (
              <div
                key={i}
                className="p-3.5 rounded-xl bg-slate-50 dark:bg-red-950/20 border border-slate-200 dark:border-red-950/40 flex items-start justify-between gap-3 text-xs"
              >
                <div>
                  <h4 className="font-extrabold text-slate-900 dark:text-white text-sm mb-1">
                    {topic.name}
                  </h4>
                  <p className="text-slate-600 dark:text-slate-300 text-xs font-normal">
                    {topic.growthDescription}
                  </p>
                  <span className="inline-block mt-2 text-[10px] font-bold text-slate-400">
                    Category: {topic.category}
                  </span>
                </div>
                <div className="text-right flex-shrink-0">
                  <span className="px-2.5 py-1 rounded-lg text-xs font-extrabold bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900">
                    Surging
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Consumer Interest Patterns */}
        <div className="bg-white dark:bg-[#180a0e] border border-slate-200/90 dark:border-red-950/60 rounded-2xl p-6 shadow-sm">
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2 mb-1">
            <Users className="w-5 h-5 text-rose-600" />
            Consumer Interest Patterns
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4 font-medium">
            Shifts in buyer expectations, sentiment vectors, and conversion drivers
          </p>

          <div className="space-y-3">
            {(insights?.consumerInterests || []).map((item, i) => (
              <div
                key={i}
                className="p-3.5 rounded-xl bg-slate-50 dark:bg-red-950/20 border border-slate-200 dark:border-red-950/40 text-xs space-y-1"
              >
                <div className="font-extrabold text-red-600 dark:text-red-400 text-xs">
                  {item.topic}
                </div>
                <p className="text-slate-600 dark:text-slate-300 text-xs leading-relaxed font-normal">
                  {item.insight}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 3. Competitor Activity Summaries */}
      <div className="bg-white dark:bg-[#180a0e] border border-slate-200/90 dark:border-red-950/60 rounded-2xl p-6 shadow-sm">
        <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2 mb-1">
          <Building2 className="w-5 h-5 text-red-600" />
          Competitor Activity Summaries
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-4 font-medium">
          Synthesized strategic directions across monitored market competitors
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {(insights?.competitorActivities || []).map((c, i) => (
            <div
              key={i}
              className="p-4 rounded-xl bg-slate-50 dark:bg-red-950/20 border border-slate-200 dark:border-red-950/40 text-xs space-y-2"
            >
              <div className="font-extrabold text-slate-900 dark:text-white text-sm">
                {c.name}
              </div>
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed font-normal">
                {c.summary || 'Active positioning updates monitored via Firecrawl.'}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* 4. Strategic Opportunities & Market Risks */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Strategic Business Opportunities */}
        <div className="bg-white dark:bg-[#180a0e] border border-slate-200/90 dark:border-red-950/60 rounded-2xl p-6 shadow-sm border-t-4 border-t-emerald-500">
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2 mb-1">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            Opportunities for Businesses
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4 font-medium">
            Actionable commercial vectors to capture market share and enhance margins
          </p>

          <div className="space-y-3">
            {(insights?.opportunities || []).map((opp, i) => (
              <div
                key={i}
                className="p-3.5 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/40 text-xs space-y-1"
              >
                <div className="font-bold text-emerald-600 dark:text-emerald-400 text-xs">
                  {opp.topic}
                </div>
                <p className="text-slate-700 dark:text-slate-300 leading-relaxed font-normal">
                  {opp.opportunity}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Potential Market Risks */}
        <div className="bg-white dark:bg-[#180a0e] border border-slate-200/90 dark:border-red-950/60 rounded-2xl p-6 shadow-sm border-t-4 border-t-red-600">
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2 mb-1">
            <AlertTriangle className="w-5 h-5 text-red-600" />
            Potential Market & Regulatory Risks
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4 font-medium">
            Threats, obsolescence hazards, and compliance boundaries to mitigate
          </p>

          <div className="space-y-3">
            {(insights?.risks || []).map((risk, i) => (
              <div
                key={i}
                className="p-3.5 rounded-xl bg-red-50/60 dark:bg-red-950/20 border border-red-200 dark:border-red-900/40 text-xs space-y-1"
              >
                <div className="font-bold text-red-600 dark:text-red-400 text-xs">
                  {risk.topic}
                </div>
                <p className="text-slate-700 dark:text-slate-300 leading-relaxed font-normal">
                  {risk.risk}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
