import React, { useState, useEffect } from 'react';
import {
  ShieldAlert,
  Plus,
  RefreshCw,
  ExternalLink,
  Zap,
  Building2,
  Trash2,
  Calendar,
  FileDiff
} from 'lucide-react';
import { Modal } from '../components/common/Modal';
import { competitorsAPI } from '../services/api';
import { useNotification } from '../context/NotificationContext';

export const CompetitorIntelligencePage = () => {
  const { showSuccess, showError } = useNotification();

  const [competitors, setCompetitors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [scanningId, setScanningId] = useState(null);
  const [expandedDiffId, setExpandedDiffId] = useState(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formName, setFormName] = useState('');
  const [formWebsite, setFormWebsite] = useState('');
  const [formProductPages, setFormProductPages] = useState('');
  const [formIndustry, setFormIndustry] = useState('Technology & AI');
  const [submitting, setSubmitting] = useState(false);

  const fetchCompetitors = async () => {
    try {
      setLoading(true);
      const res = await competitorsAPI.getAll();
      setCompetitors(res);
    } catch (err) {
      showError(err.message || 'Failed to fetch competitor records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCompetitors();
  }, []);

  const handleScanCompetitor = async (id, name) => {
    setScanningId(id);
    try {
      const res = await competitorsAPI.scan(id);
      showSuccess(`Live scan complete for ${name}! Detected ${res.newActivitiesDetected || 0} update(s).`);
      fetchCompetitors();
    } catch (err) {
      showError(err.message || `Failed to scan ${name}.`);
    } finally {
      setScanningId(null);
    }
  };

  const handleAddCompetitor = async (e) => {
    e.preventDefault();
    if (!formName || !formWebsite) {
      showError('Please provide both competitor name and website URL.');
      return;
    }

    try {
      setSubmitting(true);
      const pages = formProductPages
        .split('\n')
        .map((p) => p.trim())
        .filter(Boolean);

      await competitorsAPI.add({
        name: formName,
        websiteUrl: formWebsite,
        productPages: pages,
        industry: formIndustry
      });

      showSuccess(`Added ${formName} to real-time intelligence tracking!`);
      setIsModalOpen(false);
      setFormName('');
      setFormWebsite('');
      setFormProductPages('');
      fetchCompetitors();
    } catch (err) {
      showError(err.message || 'Failed to add competitor.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteCompetitor = async (id, name) => {
    if (!window.confirm(`Stop monitoring ${name}?`)) return;
    try {
      await competitorsAPI.delete(id);
      showSuccess(`Removed ${name} from monitoring.`);
      fetchCompetitors();
    } catch (err) {
      showError(err.message || 'Failed to remove competitor.');
    }
  };

  const getActivityBadge = (type) => {
    switch (type) {
      case 'launch':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">Launch</span>;
      case 'feature':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 border border-red-500/30">Feature</span>;
      case 'repositioning':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-500/30">Positioning</span>;
      case 'campaign':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 dark:bg-amber-950/30 text-amber-600 dark:text-amber-400 border border-amber-500/30">Campaign</span>;
      default:
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-300">Update</span>;
    }
  };

  const getImpactBadge = (level) => {
    if (level === 'high') {
      return <span className="text-[10px] font-bold text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/40 px-2 py-0.5 rounded">High Impact</span>;
    }
    if (level === 'medium') {
      return <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 px-2 py-0.5 rounded">Med Impact</span>;
    }
    return <span className="text-[10px] font-bold text-slate-500 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">Low Impact</span>;
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <ShieldAlert className="w-6 h-6 text-red-600" />
            Competitor Intelligence & Live Diff Monitor
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 font-medium">
            Crawls competitor websites, product pages, and live news, tracking exact webpage snapshot diffs over time
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white font-bold text-xs sm:text-sm shadow-md shadow-red-500/25 flex items-center gap-2 self-start sm:self-auto transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>Add Competitor Target</span>
        </button>
      </div>

      {loading ? (
        <div className="py-12 text-center text-xs text-slate-400">Loading monitored competitors...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {competitors.map((comp) => {
            const isScanning = scanningId === comp._id;
            const isExpanded = expandedDiffId === comp._id;
            return (
              <div
                key={comp._id}
                className="bg-white dark:bg-[#180a0e] border border-slate-200/90 dark:border-red-950/60 rounded-2xl p-5 shadow-sm flex flex-col justify-between hover:border-red-300 transition-all"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <span className="px-2.5 py-0.5 rounded text-[10px] font-bold bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900/40">
                      {comp.industry || 'Technology'}
                    </span>
                    <button
                      onClick={() => handleDeleteCompetitor(comp._id, comp.name)}
                      className="text-slate-400 hover:text-red-600 p-1 transition-colors"
                      title="Remove Competitor"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2 mb-1">
                    <Building2 className="w-4 h-4 text-red-600" />
                    {comp.name}
                  </h3>

                  <a
                    href={comp.websiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-red-600 hover:text-red-700 font-bold mb-2"
                  >
                    <span className="truncate max-w-[220px]">{comp.websiteUrl}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>

                  {comp.productPages && comp.productPages.length > 0 && (
                    <div className="flex flex-wrap gap-1 mb-3">
                      {comp.productPages.map((p, idx) => (
                        <span key={idx} className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10px] font-mono text-slate-500 truncate max-w-[190px]">
                          {p.replace(/https?:\/\//i, '')}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-red-950/20 border border-slate-100 dark:border-red-950/40 text-xs text-slate-700 dark:text-slate-300 mb-3 leading-relaxed font-normal">
                    <span className="font-bold text-slate-900 dark:text-white block text-[11px] mb-1">
                      Latest Live Intelligence:
                    </span>
                    {comp.lastActivitySummary || 'Baseline scan pending.'}
                  </div>

                  {comp.lastDiffSummary && (
                    <div className="mb-3">
                      <button
                        type="button"
                        onClick={() => setExpandedDiffId(isExpanded ? null : comp._id)}
                        className="w-full px-3 py-1.5 rounded-lg bg-red-50/60 dark:bg-red-950/30 border border-red-200/70 dark:border-red-900/40 text-[11px] font-bold text-red-700 dark:text-red-300 flex items-center justify-between"
                      >
                        <span className="flex items-center gap-1.5 truncate">
                          <FileDiff className="w-3.5 h-3.5 flex-shrink-0" />
                          {comp.lastDiffSummary}
                        </span>
                        <span>{isExpanded ? 'Hide' : 'Snapshot'}</span>
                      </button>

                      {isExpanded && (
                        <div className="mt-2 p-2.5 rounded-xl bg-slate-950 text-slate-300 font-mono text-[10px] max-h-36 overflow-y-auto whitespace-pre-wrap">
                          {comp.lastContentSnapshot?.slice(0, 900) || 'No snapshot captured yet. Click Scan Intelligence.'}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-red-950/60 flex items-center justify-between text-xs">
                  <span className="text-slate-500 text-[11px] font-medium">
                    {comp.recentActivities?.length || 0} tracked • {comp.lastScannedAt ? new Date(comp.lastScannedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Pending'}
                  </span>
                  <button
                    onClick={() => handleScanCompetitor(comp._id, comp.name)}
                    disabled={isScanning}
                    className="px-3 py-1.5 rounded-lg bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 hover:bg-red-100 border border-red-200 dark:border-red-900 font-bold flex items-center gap-1.5 transition-colors disabled:opacity-50 text-[11px]"
                  >
                    {isScanning ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>Crawling...</span>
                      </>
                    ) : (
                      <>
                        <Zap className="w-3.5 h-3.5" />
                        <span>Scan Live</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Timeline */}
      <div className="bg-white dark:bg-[#180a0e] border border-slate-200/90 dark:border-red-950/60 rounded-2xl p-6 shadow-sm">
        <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2 mb-1">
          <Zap className="w-5 h-5 text-red-600" />
          Competitor Activity Change Log & Timeline
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-6 font-medium">
          Real-time detected launches, feature updates, and news movements
        </p>

        <div className="space-y-4">
          {competitors.flatMap((c) =>
            (c.recentActivities || []).map((act, idx) => ({ ...act, competitorName: c.name, key: `${c._id}-${idx}` }))
          ).length > 0 ? (
            competitors
              .flatMap((c) =>
                (c.recentActivities || []).map((act, idx) => ({
                  ...act,
                  competitorName: c.name,
                  key: `${c._id}-${idx}`
                }))
              )
              .sort((a, b) => new Date(b.detectedAt) - new Date(a.detectedAt))
              .map((activity) => (
                <div
                  key={activity.key}
                  className="p-4 rounded-xl bg-slate-50/70 dark:bg-red-950/20 border border-slate-200/80 dark:border-red-950/40 hover:border-red-300 transition-colors flex flex-col sm:flex-row sm:items-start justify-between gap-3 text-xs"
                >
                  <div className="space-y-1.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-extrabold text-slate-900 dark:text-white text-sm">
                        {activity.competitorName}: {activity.title}
                      </span>
                      {getActivityBadge(activity.type)}
                      {getImpactBadge(activity.impactLevel)}
                    </div>
                    <p className="text-slate-600 dark:text-slate-300 leading-relaxed font-normal">
                      {activity.description}
                    </p>
                  </div>

                  <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 flex-shrink-0 text-slate-400 text-[11px]">
                    <span className="flex items-center gap-1 font-medium">
                      <Calendar className="w-3.5 h-3.5" />
                      {new Date(activity.detectedAt).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric'
                      })}
                    </span>
                    {activity.sourceUrl && (
                      <a
                        href={activity.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-red-600 hover:text-red-700 inline-flex items-center gap-1 font-bold"
                      >
                        Source <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>
              ))
          ) : (
            <div className="py-12 text-center text-slate-400 text-xs font-medium">
              No competitor activities detected yet. Click "Scan Live" on a competitor card above.
            </div>
          )}
        </div>
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Add Competitor to Live Monitoring"
        subtitle="Track website diffs, product pages, and real-time news coverage"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleAddCompetitor} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
              Competitor Organization Name
            </label>
            <input
              type="text"
              value={formName}
              onChange={(e) => setFormName(e.target.value)}
              placeholder="e.g. OpenAI, Anthropic, Mistral"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-red-950/60 bg-slate-50 dark:bg-red-950/20 text-xs text-slate-900 dark:text-white"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
              Primary Website URL
            </label>
            <input
              type="url"
              value={formWebsite}
              onChange={(e) => setFormWebsite(e.target.value)}
              placeholder="https://company.com/news"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-red-950/60 bg-slate-50 dark:bg-red-950/20 text-xs text-slate-900 dark:text-white"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
              Key Product / Pricing / Changelog URLs (One per line)
            </label>
            <textarea
              rows={3}
              value={formProductPages}
              onChange={(e) => setFormProductPages(e.target.value)}
              placeholder="https://company.com/pricing&#10;https://company.com/blog"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-red-950/60 bg-slate-50 dark:bg-red-950/20 text-xs text-slate-900 dark:text-white font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
              Industry Segment
            </label>
            <input
              type="text"
              value={formIndustry}
              onChange={(e) => setFormIndustry(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-red-950/60 bg-slate-50 dark:bg-red-950/20 text-xs text-slate-900 dark:text-white"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-xl font-bold text-white bg-gradient-to-r from-red-600 to-rose-600 text-xs shadow-md shadow-red-500/20 disabled:opacity-50"
          >
            {submitting ? 'Registering...' : 'Start Live Tracking'}
          </button>
        </form>
      </Modal>
    </div>
  );
};
