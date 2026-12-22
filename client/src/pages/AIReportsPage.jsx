import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  FileText,
  Sparkles,
  Download,
  Printer,
  Trash2,
  Calendar,
  ArrowRight,
  RefreshCw,
  FileCode
} from 'lucide-react';
import { Modal } from '../components/common/Modal';
import { reportsAPI } from '../services/api';
import { useNotification } from '../context/NotificationContext';

export const AIReportsPage = () => {
  const [searchParams] = useSearchParams();
  const { showSuccess, showError } = useNotification();

  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  const [selectedReport, setSelectedReport] = useState(null);
  const [isViewerOpen, setIsViewerOpen] = useState(false);

  const fetchReports = async () => {
    try {
      setLoading(true);
      const res = await reportsAPI.getAll();
      setReports(res);

      const targetReportId = searchParams.get('reportId');
      if (targetReportId) {
        const found = res.find((r) => r._id === targetReportId);
        if (found) {
          setSelectedReport(found);
          setIsViewerOpen(true);
        }
      }
    } catch (err) {
      showError(err.message || 'Failed to fetch saved reports.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, [searchParams]);

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      const res = await reportsAPI.generate();
      showSuccess('Live AI Intelligence Report generated & archived!');
      setReports((prev) => [res.report, ...prev]);
      setSelectedReport(res.report);
      setIsViewerOpen(true);
    } catch (err) {
      showError(err.message || 'Failed to generate report.');
    } finally {
      setGenerating(false);
    }
  };

  const handleDelete = async (id, e) => {
    e.stopPropagation();
    if (!window.confirm('Delete this saved report?')) return;
    try {
      await reportsAPI.delete(id);
      showSuccess('Report deleted.');
      setReports((prev) => prev.filter((r) => r._id !== id));
      if (selectedReport?._id === id) setIsViewerOpen(false);
    } catch (err) {
      showError(err.message || 'Failed to delete report.');
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <FileText className="w-6 h-6 text-red-600" />
            AI Intelligence Reports Archive
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 font-medium">
            Browse, inspect, export (.MD / .HTML / Print PDF), or synthesize executive briefings from live market signals
          </p>
        </div>

        <button
          onClick={handleGenerate}
          disabled={generating}
          className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white font-bold text-xs sm:text-sm shadow-md shadow-red-500/25 flex items-center gap-2 self-start sm:self-auto transition-all disabled:opacity-50"
        >
          {generating ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin" />
              <span>Synthesizing Report...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              <span>Generate AI Market Report</span>
            </>
          )}
        </button>
      </div>

      {loading ? (
        <div className="py-20 text-center text-slate-400">
          <RefreshCw className="w-8 h-8 text-red-600 animate-spin mx-auto mb-2" />
          <p className="text-xs font-bold">Loading Report Archive...</p>
        </div>
      ) : reports.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {reports.map((report) => (
            <div
              key={report._id}
              onClick={() => {
                setSelectedReport(report);
                setIsViewerOpen(true);
              }}
              className="group bg-white dark:bg-[#180a0e] border border-slate-200/90 dark:border-red-950/60 hover:border-red-400 rounded-2xl p-5 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-200 cursor-pointer flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900 uppercase tracking-wider">
                    {report.reportType || 'Comprehensive'}
                  </span>
                  <button
                    onClick={(e) => handleDelete(report._id, e)}
                    className="text-slate-400 hover:text-red-600 p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                    title="Delete report"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <h3 className="text-base font-extrabold text-slate-900 dark:text-white group-hover:text-red-600 transition-colors mb-2 line-clamp-2">
                  {report.title}
                </h3>

                <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-3 mb-4 leading-relaxed font-normal">
                  {report.structuredData?.executiveSummary || report.generatedContent?.slice(0, 160) + '...'}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-red-950/40 flex items-center justify-between text-xs text-slate-500">
                <span className="flex items-center gap-1 text-[11px] font-medium">
                  <Calendar className="w-3 h-3 text-slate-400" />
                  {new Date(report.generatedAt).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric'
                  })}
                </span>
                <span className="text-red-600 font-bold flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                  Read Report <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="py-16 bg-white dark:bg-[#180a0e] border border-slate-200 dark:border-red-950/60 rounded-2xl text-center p-8">
          <FileText className="w-12 h-12 text-slate-400 mx-auto mb-3 opacity-60" />
          <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1">
            No reports generated yet
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto mb-4">
            Click "Generate AI Market Report" above or ask the AI Agent to compile an executive briefing from live signals.
          </p>
        </div>
      )}

      {selectedReport && (
        <Modal
          isOpen={isViewerOpen}
          onClose={() => setIsViewerOpen(false)}
          title={selectedReport.title}
          subtitle={`Generated on ${new Date(selectedReport.generatedAt).toLocaleString()} by ${selectedReport.generatedBy || 'MarketSignal AI Engine'}`}
          maxWidth="max-w-4xl"
        >
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-200 dark:border-red-950/60">
              <div className="flex items-center gap-2 text-xs">
                <span className="px-2.5 py-0.5 rounded bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 font-bold border border-red-200 dark:border-red-900">
                  {selectedReport.metadata?.totalTrends || 0} Trends
                </span>
                <span className="px-2.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold">
                  {selectedReport.metadata?.totalSignals || 0} Signals
                </span>
              </div>

              <div className="flex items-center gap-2">
                <a
                  href={reportsAPI.exportUrl(selectedReport._id, 'md')}
                  download
                  className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-red-950/60 bg-slate-100 dark:bg-red-950/30 text-xs font-bold hover:text-red-600 flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>.MD</span>
                </a>
                <a
                  href={reportsAPI.exportUrl(selectedReport._id, 'html')}
                  download
                  className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-red-950/60 bg-slate-100 dark:bg-red-950/30 text-xs font-bold hover:text-red-600 flex items-center gap-1.5"
                >
                  <FileCode className="w-3.5 h-3.5" />
                  <span>.HTML</span>
                </a>
                <button
                  onClick={handlePrint}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-red-950/60 bg-slate-100 dark:bg-red-950/30 text-xs font-bold hover:text-red-600 flex items-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print / PDF</span>
                </button>
              </div>
            </div>

            <div className="prose dark:prose-invert max-w-none text-xs sm:text-sm leading-relaxed space-y-4">
              <div className="p-6 rounded-2xl bg-slate-50/70 dark:bg-red-950/20 border border-slate-200 dark:border-red-950/40 whitespace-pre-wrap font-sans text-slate-800 dark:text-slate-200 font-normal">
                {selectedReport.generatedContent}
              </div>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
