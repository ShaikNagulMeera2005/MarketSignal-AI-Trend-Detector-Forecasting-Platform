import React from 'react';

export const TrendStatusBadge = ({ status, size = 'sm' }) => {
  const norm = (status || 'NEW').toUpperCase();

  const sizeClasses = size === 'lg' ? 'px-3 py-1 text-xs font-bold' : 'px-2.5 py-0.5 text-[11px] font-semibold';

  switch (norm) {
    case 'NEW':
      return (
        <span className={`inline-flex items-center gap-1.5 rounded-full border border-red-500/40 bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 shadow-sm shadow-red-500/10 ${sizeClasses}`}>
          <span className="w-1.5 h-1.5 rounded-full bg-red-600 dark:bg-red-500 animate-ping"></span>
          NEW
        </span>
      );
    case 'STRENGTHENING':
      return (
        <span className={`inline-flex items-center gap-1.5 rounded-full border border-rose-500/40 bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 font-bold ${sizeClasses}`}>
          <span className="w-1.5 h-1.5 rounded-full bg-rose-600"></span>
          STRENGTHENING
        </span>
      );
    case 'STABLE':
      return (
        <span className={`inline-flex items-center gap-1.5 rounded-full border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 ${sizeClasses}`}>
          <span className="w-1.5 h-1.5 rounded-full bg-slate-500"></span>
          STABLE
        </span>
      );
    case 'DECLINING':
      return (
        <span className={`inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-50 dark:bg-amber-950/30 text-amber-600 dark:text-amber-400 ${sizeClasses}`}>
          <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
          DECLINING
        </span>
      );
    case 'FADING':
      return (
        <span className={`inline-flex items-center gap-1.5 rounded-full border border-gray-400/40 bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 ${sizeClasses}`}>
          <span className="w-1.5 h-1.5 rounded-full bg-gray-400"></span>
          FADING
        </span>
      );
    default:
      return (
        <span className={`inline-flex items-center rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 text-slate-600 ${sizeClasses}`}>
          {norm}
        </span>
      );
  }
};

export const SentimentBadge = ({ sentiment }) => {
  const norm = (sentiment || 'neutral').toLowerCase();
  if (norm === 'positive') {
    return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">Positive</span>;
  }
  if (norm === 'negative') {
    return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 border border-red-500/30">Negative</span>;
  }
  return <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700">Neutral</span>;
};
