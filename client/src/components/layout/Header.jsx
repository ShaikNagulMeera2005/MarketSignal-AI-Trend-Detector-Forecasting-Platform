import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Menu,
  Sun,
  Moon,
  Zap,
  LogOut,
  RefreshCw,
  Flame,
  Brain,
  Bell,
  Bot,
  Check,
  Clock
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';
import { systemAPI, discoveryAPI, alertsAPI } from '../../services/api';

export const Header = ({ onOpenSidebar, pageTitle = 'Dashboard' }) => {
  const { toggleTheme, isDark } = useTheme();
  const { user, logout } = useAuth();
  const { showSuccess, showError } = useNotification();
  const navigate = useNavigate();

  const [systemStatus, setSystemStatus] = useState(null);
  const [isScanning, setIsScanning] = useState(false);
  const [alertData, setAlertData] = useState({ events: [], unreadCount: 0 });
  const [bellOpen, setBellOpen] = useState(false);
  const bellRef = useRef(null);

  const fetchHeaderData = async () => {
    try {
      const [statusRes, alertsRes] = await Promise.all([
        systemAPI.getStatus(),
        alertsAPI.getEvents(12)
      ]);
      setSystemStatus(statusRes);
      setAlertData(alertsRes || { events: [], unreadCount: 0 });
    } catch (_) {
      // Silent fallback
    }
  };

  useEffect(() => {
    fetchHeaderData();
    const timer = setInterval(fetchHeaderData, 20000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (bellRef.current && !bellRef.current.contains(e.target)) {
        setBellOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleQuickScan = async () => {
    setIsScanning(true);
    try {
      const res = await discoveryAPI.quickScan('Artificial Intelligence & Autonomous Agents');
      showSuccess('Real-time scan dispatched! Streaming live progress...');
      navigate(`/discover?scanId=${res.scanId}`);
    } catch (err) {
      showError(err.message || 'Failed to dispatch scan.');
    } finally {
      setIsScanning(false);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await alertsAPI.markAllRead();
      fetchHeaderData();
    } catch (_) {}
  };

  const handleMarkRead = async (id) => {
    try {
      await alertsAPI.markRead(id);
      fetchHeaderData();
    } catch (_) {}
  };

  return (
    <header className="sticky top-0 z-30 h-16 bg-white/90 dark:bg-[#12070a]/90 backdrop-blur-md border-b border-slate-200/90 dark:border-red-950/60 px-4 sm:px-6 flex items-center justify-between">
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onOpenSidebar}
          className="p-2 rounded-lg text-slate-500 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400 lg:hidden hover:bg-red-50 dark:hover:bg-red-950/30"
          aria-label="Toggle Navigation"
        >
          <Menu className="w-5 h-5" />
        </button>
        <h1 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white tracking-tight truncate">
          {pageTitle}
        </h1>
      </div>

      <div className="flex items-center gap-2 sm:gap-2.5">
        {/* Live System Status Pill */}
        <div className="hidden xl:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-red-950/20 border border-slate-200 dark:border-red-950/60 text-[11px] font-medium">
          <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span className="font-mono text-red-600 dark:text-red-400 font-bold">
              {systemStatus?.database?.mode?.includes('MongoDB') ? 'MongoDB Live' : 'Persisted Live'}
            </span>
          </div>
          <span className="text-slate-300 dark:text-slate-700">|</span>
          <div className="flex items-center gap-1 text-slate-600 dark:text-slate-300">
            <Flame className="w-3.5 h-3.5 text-red-600" />
            <span className="font-semibold">
              {systemStatus?.integrations?.firecrawl?.configured ? 'Firecrawl API' : 'Live Web Feeds'}
            </span>
          </div>
          <span className="text-slate-300 dark:text-slate-700">|</span>
          <Link to="/alerts" className="flex items-center gap-1 text-slate-600 dark:text-slate-300 hover:text-red-600">
            <Clock className="w-3.5 h-3.5 text-rose-600" />
            <span className="font-semibold">
              {systemStatus?.scheduler?.enabled ? `Auto ${systemStatus?.scheduler?.intervalMinutes || 60}m` : 'Scheduler Off'}
            </span>
          </Link>
        </div>

        {/* AI Agent Quick Launcher */}
        <button
          onClick={() => navigate('/agent')}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-900/40 transition-colors"
        >
          <Bot className="w-4 h-4" />
          <span className="hidden sm:inline">AI Agent</span>
        </button>

        {/* Quick Scan CTA */}
        <button
          onClick={handleQuickScan}
          disabled={isScanning}
          className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-red-600 via-rose-600 to-red-700 hover:from-red-500 hover:to-rose-500 shadow-md shadow-red-500/25 active:scale-95 transition-all duration-150 disabled:opacity-50"
        >
          {isScanning ? (
            <>
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              <span className="hidden md:inline">Scanning...</span>
            </>
          ) : (
            <>
              <Zap className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Quick Live Scan</span>
            </>
          )}
        </button>

        {/* Real-time Notification Bell */}
        <div className="relative" ref={bellRef}>
          <button
            onClick={() => setBellOpen(o => !o)}
            className="relative p-2 rounded-xl text-slate-500 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400 bg-slate-100 dark:bg-red-950/30 hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors"
            title="Live Watchlist Alerts"
            aria-label="Live Watchlist Alerts"
          >
            <Bell className="w-4 h-4" />
            {alertData.unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-extrabold flex items-center justify-center shadow">
                {alertData.unreadCount > 9 ? '9+' : alertData.unreadCount}
              </span>
            )}
          </button>

          {bellOpen && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-white dark:bg-[#180a0e] border border-slate-200 dark:border-red-950/70 shadow-2xl z-50 overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-100 dark:border-red-950/60 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Brain className="w-4 h-4 text-red-600" />
                  <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                    Live Alerts ({alertData.unreadCount} unread)
                  </span>
                </div>
                {alertData.unreadCount > 0 && (
                  <button
                    onClick={handleMarkAllRead}
                    className="text-[11px] font-bold text-red-600 hover:underline flex items-center gap-1"
                  >
                    <Check className="w-3 h-3" /> Mark all read
                  </button>
                )}
              </div>

              <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-red-950/40">
                {(alertData.events || []).length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-400">
                    No alerts triggered yet. Configure watchlists in Alerts & Automation.
                  </div>
                ) : (
                  alertData.events.slice(0, 8).map((ev) => (
                    <div
                      key={ev._id}
                      onClick={() => handleMarkRead(ev._id)}
                      className={`p-3.5 text-xs cursor-pointer hover:bg-red-50/40 dark:hover:bg-red-950/30 transition-colors ${
                        !ev.read ? 'bg-red-50/30 dark:bg-red-950/20' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                          ev.severity === 'high'
                            ? 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300'
                            : 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                        }`}>
                          {ev.severity}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {new Date(ev.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <p className="font-bold text-slate-900 dark:text-white line-clamp-1">{ev.title}</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 mt-0.5">{ev.message}</p>
                    </div>
                  ))
                )}
              </div>

              <div className="p-2.5 bg-slate-50 dark:bg-red-950/20 border-t border-slate-100 dark:border-red-950/60 text-center">
                <button
                  onClick={() => { setBellOpen(false); navigate('/alerts'); }}
                  className="text-xs font-bold text-red-600 hover:text-red-700"
                >
                  Open Alerts & Automation Console →
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Theme Toggle */}
        <button
          onClick={toggleTheme}
          className="p-2 rounded-xl text-slate-500 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400 bg-slate-100 dark:bg-red-950/30 hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors"
          title={`Switch to ${isDark ? 'light' : 'dark'} mode`}
          aria-label="Toggle Theme"
        >
          {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-red-600" />}
        </button>

        {/* Logout */}
        {user && (
          <button
            onClick={logout}
            className="p-2 rounded-xl text-slate-400 hover:text-red-600 bg-slate-100 dark:bg-red-950/30 hover:bg-red-50 transition-colors"
            title="Sign Out"
            aria-label="Sign Out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        )}
      </div>
    </header>
  );
};
