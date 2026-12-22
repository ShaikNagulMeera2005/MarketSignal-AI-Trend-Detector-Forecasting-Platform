import React, { useState, useEffect } from 'react';
import {
  Radio,
  Plus,
  ExternalLink,
  Trash2,
  RefreshCw,
  Globe,
  Calendar,
  CheckCircle2,
  XCircle,
  Zap,
  Building2,
  BookOpen,
  MessageSquare
} from 'lucide-react';
import { Modal } from '../components/common/Modal';
import { sourcesAPI } from '../services/api';
import { useNotification } from '../context/NotificationContext';

export const SourcesPage = () => {
  const { showSuccess, showError } = useNotification();

  const [sources, setSources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [crawlingId, setCrawlingId] = useState(null);

  // Add Source Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formUrl, setFormUrl] = useState('');
  const [formName, setFormName] = useState('');
  const [formType, setFormType] = useState('publication');
  const [formCategory, setFormCategory] = useState('Technology & AI');
  const [formNotes, setFormNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchSources = async () => {
    try {
      setLoading(true);
      const res = await sourcesAPI.getAll();
      setSources(res);
    } catch (err) {
      showError(err.message || 'Failed to fetch monitored sources.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSources();
  }, []);

  const handleToggle = async (id, currentActive, name) => {
    try {
      const res = await sourcesAPI.toggle(id);
      showSuccess(`Source ${name} is now ${res.source.active ? 'active' : 'disabled'}.`);
      setSources((prev) =>
        prev.map((s) => (s._id === id ? { ...s, active: res.source.active } : s))
      );
    } catch (err) {
      showError(err.message || 'Failed to toggle source status.');
    }
  };

  const handleScanSource = async (id, name) => {
    setCrawlingId(id);
    try {
      const res = await sourcesAPI.scan(id);
      showSuccess(res.message || `Source ${name} crawled and analyzed in real time!`);
      fetchSources();
    } catch (err) {
      showError(err.message || `Failed to crawl ${name}.`);
    } finally {
      setCrawlingId(null);
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Are you sure you want to remove "${name}" from monitored sources?`)) return;
    try {
      await sourcesAPI.delete(id);
      showSuccess(`Removed "${name}" from registry.`);
      setSources((prev) => prev.filter((s) => s._id !== id));
    } catch (err) {
      showError(err.message || 'Failed to delete source.');
    }
  };

  const handleAddSource = async (e) => {
    e.preventDefault();
    if (!formUrl || !formUrl.startsWith('http')) {
      showError('Please provide a valid URL starting with http:// or https://');
      return;
    }

    try {
      setSubmitting(true);
      await sourcesAPI.add({
        url: formUrl,
        name: formName,
        sourceType: formType,
        category: formCategory,
        notes: formNotes
      });
      showSuccess('Source added to monitoring registry!');
      setIsModalOpen(false);
      setFormUrl('');
      setFormName('');
      setFormNotes('');
      fetchSources();
    } catch (err) {
      showError(err.message || 'Failed to add source.');
    } finally {
      setSubmitting(false);
    }
  };

  const getTypeIcon = (type) => {
    switch (type) {
      case 'competitor':
        return <Building2 className="w-3.5 h-3.5 text-red-600" />;
      case 'publication':
        return <BookOpen className="w-3.5 h-3.5 text-rose-600" />;
      case 'social_media':
        return <MessageSquare className="w-3.5 h-3.5 text-amber-600" />;
      default:
        return <Globe className="w-3.5 h-3.5 text-slate-600" />;
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <Radio className="w-6 h-6 text-red-600" />
            Source Management & Monitoring Registry
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 font-medium">
            Manage industry publications, competitor domains, product pages, and forums crawled by Firecrawl
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white font-bold text-xs sm:text-sm shadow-md shadow-red-500/25 flex items-center gap-2 self-start sm:self-auto transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>Add Monitored Source</span>
        </button>
      </div>

      {/* Sources Table Card */}
      <div className="bg-white dark:bg-[#180a0e] border border-slate-200/90 dark:border-red-950/60 rounded-2xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-red-950/60 text-[11px] font-bold uppercase tracking-wider text-slate-500 bg-red-50/40 dark:bg-red-950/20">
                <th className="py-3.5 px-4">Source Name & Domain</th>
                <th className="py-3.5 px-4">Type</th>
                <th className="py-3.5 px-4">Category</th>
                <th className="py-3.5 px-4">Signals Extracted</th>
                <th className="py-3.5 px-4">Last Scanned Date</th>
                <th className="py-3.5 px-4">Monitoring Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-red-950/40 text-xs">
              {sources.map((src) => {
                const isCrawling = crawlingId === src._id;
                return (
                  <tr
                    key={src._id}
                    className="hover:bg-red-50/40 dark:hover:bg-red-950/20 transition-colors"
                  >
                    {/* Source Name & URL */}
                    <td className="py-3.5 px-4 font-bold text-slate-900 dark:text-slate-100 max-w-xs">
                      <div>
                        <div className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                          {src.name || 'Web Source'}
                        </div>
                        <a
                          href={src.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] text-red-600 hover:text-red-700 font-bold truncate max-w-[220px]"
                        >
                          <span className="truncate">{src.url}</span>
                          <ExternalLink className="w-3 h-3 flex-shrink-0" />
                        </a>
                      </div>
                    </td>

                    {/* Type */}
                    <td className="py-3.5 px-4">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 capitalize">
                        {getTypeIcon(src.sourceType)}
                        {src.sourceType?.replace('_', ' ') || 'Publication'}
                      </span>
                    </td>

                    {/* Category */}
                    <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300 font-medium">
                      {src.category || 'General'}
                    </td>

                    {/* Signals Extracted */}
                    <td className="py-3.5 px-4 font-extrabold text-red-600 dark:text-red-400">
                      <span className="px-2 py-0.5 rounded bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900">
                        {src.signalCount || 0} signals
                      </span>
                    </td>

                    {/* Last Scanned Date */}
                    <td className="py-3.5 px-4 text-slate-500 dark:text-slate-400 whitespace-nowrap font-medium">
                      {src.lastScannedAt ? (
                        new Date(src.lastScannedAt).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })
                      ) : (
                        <span className="text-slate-400 italic">Never scanned</span>
                      )}
                    </td>

                    {/* Monitoring Status Switch */}
                    <td className="py-3.5 px-4">
                      <button
                        onClick={() => handleToggle(src._id, src.active, src.name)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold transition-all ${
                          src.active
                            ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 border border-emerald-500/30'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-500 border border-slate-300'
                        }`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${src.active ? 'bg-emerald-500' : 'bg-slate-400'}`}></span>
                        {src.active ? 'Active' : 'Disabled'}
                      </button>
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleScanSource(src._id, src.name)}
                          disabled={isCrawling}
                          className="px-2.5 py-1.5 rounded-lg bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 hover:bg-red-100 border border-red-200 dark:border-red-900 font-bold text-[11px] flex items-center gap-1 transition-colors disabled:opacity-50"
                          title="Crawl source with Firecrawl now"
                        >
                          <Zap className={`w-3.5 h-3.5 ${isCrawling ? 'animate-spin' : ''}`} />
                          <span>{isCrawling ? 'Crawling...' : 'Crawl'}</span>
                        </button>

                        <button
                          onClick={() => handleDelete(src._id, src.name)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                          title="Remove source"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Source Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Add Monitored Source"
        subtitle="Register website, competitor feed, or publication for Firecrawl scraping"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleAddSource} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
              Source URL
            </label>
            <input
              type="url"
              value={formUrl}
              onChange={(e) => setFormUrl(e.target.value)}
              placeholder="https://techcrunch.com/category/ai"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-red-950/60 bg-slate-50 dark:bg-red-950/20 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-red-500"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
              Display Name (Optional)
            </label>
            <input
              type="text"
              value={formName}
              onChange={(e) => setFormName(e.target.value)}
              placeholder="e.g. TechCrunch AI Beat"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-red-950/60 bg-slate-50 dark:bg-red-950/20 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-red-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                Source Type
              </label>
              <select
                value={formType}
                onChange={(e) => setFormType(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-red-950/60 bg-slate-50 dark:bg-red-950/20 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-red-500"
              >
                <option value="publication">Industry Publication</option>
                <option value="competitor">Competitor Announcement</option>
                <option value="product_page">Product Page</option>
                <option value="social_media">Public Discussion / Forum</option>
                <option value="tech_blog">Technology Blog</option>
                <option value="news">News Article</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                Category
              </label>
              <input
                type="text"
                value={formCategory}
                onChange={(e) => setFormCategory(e.target.value)}
                placeholder="e.g. AI & Automation"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-red-950/60 bg-slate-50 dark:bg-red-950/20 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-red-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
              Internal Analyst Notes
            </label>
            <textarea
              rows={2}
              value={formNotes}
              onChange={(e) => setFormNotes(e.target.value)}
              placeholder="Why this source is high-signal..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-red-950/60 bg-slate-50 dark:bg-red-950/20 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-red-500"
            />
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-xl font-bold text-white bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-xs transition-all disabled:opacity-50 shadow-md shadow-red-500/25"
            >
              {submitting ? 'Registering Source...' : 'Save Source'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
