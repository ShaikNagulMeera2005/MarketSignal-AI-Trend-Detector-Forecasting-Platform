import React from 'react';
import { TrendStatusBadge } from '../common/Badge';
import {
  TrendingUp,
  Brain,
  ArrowRight,
  Sparkles
} from 'lucide-react';

export const TrendCard = ({ trend, onSelect }) => {
  const score = trend.trendScore || 50;
  const confidence = trend.confidenceScore || 80;
  const signalCount = trend.signalCount || 1;

  return (
    <div
      onClick={() => onSelect(trend)}
      className="group relative flex flex-col justify-between bg-white dark:bg-[#180a0e] border border-slate-200/90 dark:border-red-950/60 hover:border-red-500/60 dark:hover:border-red-600/60 rounded-2xl p-5 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-200 cursor-pointer"
    >
      <div>
        {/* Top Meta row */}
        <div className="flex items-start justify-between gap-3 mb-3">
          <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-900/40 truncate max-w-[180px]">
            {trend.category || 'General Tech'}
          </span>
          <TrendStatusBadge status={trend.trendStatus} />
        </div>

        {/* Title */}
        <h3 className="text-base font-extrabold text-slate-900 dark:text-white group-hover:text-red-600 dark:group-hover:text-red-400 transition-colors line-clamp-2 mb-2">
          {trend.name}
        </h3>

        {/* Short AI Summary */}
        <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-3 mb-4 leading-relaxed font-normal">
          {trend.aiSummary || trend.description}
        </p>
      </div>

      {/* Metrics & Footer */}
      <div className="pt-4 border-t border-slate-100 dark:border-red-950/60">
        <div className="grid grid-cols-3 gap-2 text-center mb-3">
          {/* Trend Score */}
          <div className="p-2 rounded-xl bg-slate-50 dark:bg-red-950/20 border border-slate-100 dark:border-red-950/40">
            <span className="text-[10px] uppercase font-bold text-slate-400 block mb-0.5">
              Score
            </span>
            <span className="text-sm font-extrabold text-slate-900 dark:text-white">
              {score}
              <span className="text-[10px] text-slate-400 font-normal">/100</span>
            </span>
          </div>

          {/* Confidence */}
          <div className="p-2 rounded-xl bg-slate-50 dark:bg-red-950/20 border border-slate-100 dark:border-red-950/40">
            <span className="text-[10px] uppercase font-bold text-slate-400 block mb-0.5">
              Confidence
            </span>
            <span className="text-sm font-extrabold text-slate-900 dark:text-white">
              {confidence}%
            </span>
          </div>

          {/* Signals */}
          <div className="p-2 rounded-xl bg-red-50/60 dark:bg-red-950/30 border border-red-100 dark:border-red-900/40">
            <span className="text-[10px] uppercase font-bold text-red-600 dark:text-red-400 block mb-0.5">
              Signals
            </span>
            <span className="text-sm font-extrabold text-red-600 dark:text-red-400">
              {signalCount}
            </span>
          </div>
        </div>

        {/* Bottom CTA Action */}
        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 group-hover:text-red-600 dark:group-hover:text-red-400 font-bold transition-colors">
          <span className="flex items-center gap-1">
            <Brain className="w-3.5 h-3.5 text-red-600" />
            Memento Memory
          </span>
          <span className="flex items-center gap-1">
            Inspect Trend <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
          </span>
        </div>
      </div>
    </div>
  );
};
