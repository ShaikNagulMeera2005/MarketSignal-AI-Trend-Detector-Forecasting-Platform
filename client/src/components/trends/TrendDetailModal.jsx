import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';
import { TrendStatusBadge } from '../common/Badge';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from 'recharts';
import {
  TrendingUp,
  Brain,
  Sparkles,
  Users,
  Building2,
  Quote,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  History,
  MessageSquarePlus,
  Trash2,
  LineChart
} from 'lucide-react';
import { trendsAPI } from '../../services/api';
import { useNotification } from '../../context/NotificationContext';

export const TrendDetailModal = ({ trend, isOpen, onClose }) => {
  const { showSuccess, showError } = useNotification();
  const [notes, setNotes] = useState([]);
  const [noteInput, setNoteInput] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  useEffect(() => {
    setNotes(trend?.notes || []);
  }, [trend?._id, trend?.notes]);

  if (!trend) return null;

  const historyData = (trend.historicalObservations || []).map((obs) => ({
    date: new Date(obs.date || Date.now()).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }),
    mentions: obs.mentions || 1,
    score: obs.score || trend.trendScore || 50,
    status: obs.status || trend.trendStatus
  }));

  const displayHistory = historyData.length > 0 ? historyData : [
    { date: 'Baseline', mentions: trend.signalCount || 1, score: trend.trendScore || 50 }
  ];

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!noteInput.trim()) return;
    setSavingNote(true);
    try {
      const res = await trendsAPI.addNote(trend._id, { text: noteInput.trim() });
      setNotes(res.notes || []);
      setNoteInput('');
      showSuccess('Team annotation saved.');
    } catch (err) {
      showError(err.message || 'Failed to save annotation.');
    } finally {
      setSavingNote(false);
    }
  };

  const handleDeleteNote = async (noteId) => {
    try {
      const res = await trendsAPI.deleteNote(trend._id, noteId);
      setNotes(res.notes || []);
    } catch (err) {
      showError(err.message || 'Failed to delete annotation.');
    }
  };

  const forecast = trend.forecast;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={trend.name}
      subtitle={`Category: ${trend.category || 'General Technology'}`}
      maxWidth="max-w-5xl"
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl bg-red-50/40 dark:bg-red-950/20 border border-red-200/80 dark:border-red-900/40">
          <div className="flex items-center gap-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Trend Trajectory:
            </span>
            <TrendStatusBadge status={trend.trendStatus} size="lg" />
          </div>

          <div className="flex items-center gap-4 text-xs font-medium">
            <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
              <span className="text-slate-500">Market Score:</span>
              <span className="font-extrabold text-red-600 dark:text-red-400 px-2.5 py-0.5 rounded bg-white dark:bg-red-950/60 border border-red-200 dark:border-red-900/60">
                {trend.trendScore}/100
              </span>
            </div>

            <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
              <span className="text-slate-500">Confidence:</span>
              <span className="font-extrabold text-slate-900 dark:text-white px-2.5 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                {trend.confidenceScore}%
              </span>
            </div>

            <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
              <span className="text-slate-500">Total Signals:</span>
              <span className="font-extrabold text-red-600 dark:text-red-400 px-2.5 py-0.5 rounded bg-red-100/60 dark:bg-red-950 border border-red-300 dark:border-red-800">
                {trend.signalCount}
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-5 rounded-2xl bg-gradient-to-br from-red-500/10 via-rose-500/5 to-transparent border border-red-500/30">
            <div className="flex items-center gap-2 mb-2 text-red-600 dark:text-red-400 font-extrabold text-sm">
              <Sparkles className="w-4 h-4" />
              <span>AI Intelligence Summary</span>
            </div>
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed font-normal">
              {trend.aiSummary || trend.description}
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-gradient-to-br from-rose-500/10 via-red-500/5 to-transparent border border-rose-500/30">
            <div className="flex items-center gap-2 mb-2 text-rose-600 dark:text-rose-400 font-extrabold text-sm">
              <History className="w-4 h-4" />
              <span>Memento Historical Comparison</span>
            </div>
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed font-normal">
              {trend.historicalComparison ||
                trend.historicalObservations?.[trend.historicalObservations.length - 1]?.summary ||
                'Persistent memory tracking baseline established across live market signals.'}
            </p>
          </div>
        </div>

        {/* Memento Forecast Strip */}
        {forecast && (
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-red-950/20 border border-slate-200 dark:border-red-950/50">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                <LineChart className="w-4 h-4 text-red-600" />
                Memento Momentum Forecast ({forecast.dataPoints} observation point{forecast.dataPoints === 1 ? '' : 's'})
              </h4>
              <span className="text-[11px] font-bold text-red-600 dark:text-red-400 capitalize">
                Momentum: {forecast.momentum?.replace(/_/g, ' ')} ({forecast.dailyMentionSlope >= 0 ? '+' : ''}{forecast.dailyMentionSlope}/day)
              </span>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {(forecast.projections || []).map((p) => (
                <div key={p.horizon} className="p-3 rounded-xl bg-white dark:bg-[#12070a] border border-slate-200 dark:border-red-950/60 text-center">
                  <div className="text-[10px] font-bold uppercase text-slate-400">{p.horizon} Projection</div>
                  <div className="text-sm font-extrabold text-red-600 dark:text-red-400 mt-0.5">
                    Score {p.projectedScore}/100
                  </div>
                  <div className="text-[11px] text-slate-500">~{p.projectedMentions} mentions</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Historical Mentions Chart */}
        <div className="p-5 rounded-2xl bg-white dark:bg-[#180a0e] border border-slate-200 dark:border-red-950/60 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h4 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-red-600" />
                Historical Mention Velocity & Trend Trajectory
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-medium">
                Retrieved from persistent Memento observation log
              </p>
            </div>
          </div>

          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={displayHistory} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="redDetailGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#dc2626" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#dc2626" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#fecaca" opacity={0.3} />
                <XAxis dataKey="date" stroke="#94a3b8" fontSize={11} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="mentions"
                  stroke="#dc2626"
                  strokeWidth={3}
                  fillOpacity={1}
                  fill="url(#redDetailGrad)"
                  name="Observed Mentions"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-red-950/20 border border-slate-200 dark:border-red-950/40">
            <div className="flex items-center gap-2 text-xs font-bold text-red-600 dark:text-red-400 uppercase tracking-wider mb-2">
              <Brain className="w-4 h-4" />
              Why It's Emerging
            </div>
            <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed font-normal">
              {trend.whyEmerging || 'Propelled by recent industry developments.'}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-red-950/20 border border-slate-200 dark:border-red-950/40">
            <div className="flex items-center gap-2 text-xs font-bold text-rose-600 dark:text-rose-400 uppercase tracking-wider mb-2">
              <Users className="w-4 h-4" />
              Consumer & Market Sentiment
            </div>
            <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed font-normal">
              {trend.consumerInterest || 'Sentiment tracked across recent live feeds.'}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-red-950/20 border border-slate-200 dark:border-red-950/40">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider mb-2">
              <Building2 className="w-4 h-4 text-red-600" />
              Organizations & Ecosystem
            </div>
            <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed font-normal">
              {trend.competitorActivity || 'Active coverage across tracked organizations.'}
            </p>
          </div>
        </div>

        {trend.supportingEvidence && trend.supportingEvidence.length > 0 && (
          <div className="p-5 rounded-2xl bg-white dark:bg-[#180a0e] border border-slate-200 dark:border-red-950/60 shadow-sm">
            <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-3">
              <Quote className="w-4 h-4 text-red-600" />
              Verified Supporting Evidence & Sources
            </h4>
            <div className="space-y-3">
              {trend.supportingEvidence.map((ev, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-xl bg-red-50/50 dark:bg-red-950/20 border border-red-100 dark:border-red-950/40 flex items-start justify-between gap-4"
                >
                  <p className="text-xs text-slate-700 dark:text-slate-300 italic">"{ev.quote}"</p>
                  {ev.sourceUrl && (
                    <a
                      href={ev.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-red-600 hover:text-red-700 flex-shrink-0"
                    >
                      Source <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-5 rounded-2xl bg-emerald-500/5 border border-emerald-500/20">
            <h4 className="text-sm font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-2 mb-3">
              <CheckCircle2 className="w-4 h-4" />
              Strategic Business Opportunities
            </h4>
            <ul className="space-y-2">
              {(trend.businessOpportunities || []).map((opp, idx) => (
                <li key={idx} className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300">
                  <span className="text-emerald-600 font-bold">•</span>
                  <span>{opp}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="p-5 rounded-2xl bg-red-500/5 border border-red-500/20">
            <h4 className="text-sm font-bold text-red-600 dark:text-red-400 flex items-center gap-2 mb-3">
              <AlertTriangle className="w-4 h-4" />
              Potential Risks & Vulnerabilities
            </h4>
            <ul className="space-y-2">
              {(trend.potentialRisks || []).map((risk, idx) => (
                <li key={idx} className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300">
                  <span className="text-red-600 font-bold">•</span>
                  <span>{risk}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Team Analyst Annotations / Notes */}
        <div className="p-5 rounded-2xl bg-slate-50 dark:bg-red-950/20 border border-slate-200 dark:border-red-950/50 space-y-4">
          <h4 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <MessageSquarePlus className="w-4 h-4 text-red-600" />
            Team Analyst Annotations ({notes.length})
          </h4>

          <form onSubmit={handleAddNote} className="flex gap-2">
            <input
              type="text"
              value={noteInput}
              onChange={(e) => setNoteInput(e.target.value)}
              placeholder="Add an analyst observation, action item, or strategic note..."
              className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-red-950/60 bg-white dark:bg-[#12070a] text-xs text-slate-900 dark:text-white"
            />
            <button
              type="submit"
              disabled={savingNote || !noteInput.trim()}
              className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold disabled:opacity-50"
            >
              {savingNote ? 'Saving...' : 'Add Note'}
            </button>
          </form>

          {notes.length > 0 && (
            <div className="space-y-2 max-h-44 overflow-y-auto">
              {notes.map((n) => (
                <div
                  key={n._id}
                  className="p-3 rounded-xl bg-white dark:bg-[#12070a] border border-slate-200/80 dark:border-red-950/50 flex items-start justify-between gap-3 text-xs"
                >
                  <div>
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="font-bold text-slate-900 dark:text-white">{n.author || 'Analyst'}</span>
                      <span className="text-[10px] uppercase px-1.5 py-0.5 rounded bg-red-50 dark:bg-red-950 text-red-600 dark:text-red-300 font-bold">
                        {n.role || 'analyst'}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {n.createdAt ? new Date(n.createdAt).toLocaleString() : ''}
                      </span>
                    </div>
                    <p className="text-slate-600 dark:text-slate-300">{n.text}</p>
                  </div>
                  <button
                    onClick={() => handleDeleteNote(n._id)}
                    className="text-slate-400 hover:text-red-600 p-1"
                    title="Delete note"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
};
