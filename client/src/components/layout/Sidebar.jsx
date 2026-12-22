import React from 'react';
import { NavLink, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Bot,
  Compass,
  TrendingUp,
  Activity,
  ShieldAlert,
  Sparkles,
  Bell,
  Radio,
  FileText,
  Settings,
  Brain,
  LogIn
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const navigationItems = [
  { name: 'Dashboard', path: '/', icon: LayoutDashboard },
  { name: 'AI Market Agent', path: '/agent', icon: Bot, badge: 'Live Agent' },
  { name: 'Discover Trends', path: '/discover', icon: Compass, badge: 'SSE' },
  { name: 'Trend Explorer', path: '/explorer', icon: TrendingUp },
  { name: 'Signals Explorer', path: '/signals', icon: Activity },
  { name: 'Competitor Intel', path: '/competitors', icon: ShieldAlert },
  { name: 'Market Insights', path: '/insights', icon: Sparkles },
  { name: 'Alerts & Automation', path: '/alerts', icon: Bell },
  { name: 'Live Sources', path: '/sources', icon: Radio },
  { name: 'AI Reports', path: '/reports', icon: FileText },
  { name: 'Settings & RBAC', path: '/settings', icon: Settings },
];

export const Sidebar = ({ isOpen, onClose }) => {
  const { user } = useAuth();

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/70 backdrop-blur-sm lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-72 bg-white dark:bg-[#12070a] border-r border-slate-200/90 dark:border-red-950/60 flex flex-col transition-transform duration-300 ease-in-out lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-6 flex items-center gap-3 border-b border-slate-200/90 dark:border-red-950/60">
          <div className="relative flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-tr from-red-600 via-rose-600 to-red-500 text-white shadow-lg shadow-red-500/30">
            <Brain className="w-5 h-5" />
            <span className="absolute -top-1 -right-1 flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-400"></span>
            </span>
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-extrabold text-base tracking-tight text-slate-900 dark:text-white">
                MarketSignal
              </span>
              <span className="px-1.5 py-0.5 text-[10px] font-extrabold rounded bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900/40">
                LIVE
              </span>
            </div>
            <p className="text-[11px] font-semibold text-red-600/80 dark:text-red-400">
              Real-Time AI Intelligence
            </p>
          </div>
        </div>

        <div className="flex-1 px-4 py-4 space-y-1 overflow-y-auto">
          <div className="px-3 pb-2 text-[11px] font-bold tracking-wider uppercase text-slate-400 dark:text-slate-500">
            Intelligence Core
          </div>

          {navigationItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === '/'}
                onClick={onClose}
                className={({ isActive }) =>
                  `group flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 ${
                    isActive
                      ? 'bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 font-bold border border-red-200 dark:border-red-900/60 shadow-sm shadow-red-500/5'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-red-50/50 dark:hover:bg-red-950/20 hover:text-red-600 dark:hover:text-red-400'
                  }`
                }
              >
                <div className="flex items-center gap-3">
                  <Icon className="w-4 h-4 transition-transform group-hover:scale-110" />
                  <span>{item.name}</span>
                </div>
                {item.badge && (
                  <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-red-100 dark:bg-red-950 text-red-600 dark:text-red-300 border border-red-200 dark:border-red-800">
                    {item.badge}
                  </span>
                )}
              </NavLink>
            );
          })}
        </div>

        <div className="px-4 py-3 mx-4 mb-3 rounded-xl border border-red-100 dark:border-red-950/60 bg-red-50/60 dark:bg-red-950/20 text-xs">
          <div className="flex items-center justify-between text-[11px] font-bold text-red-700 dark:text-red-300 mb-1.5">
            <span>REAL-TIME STACK</span>
            <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
          </div>
          <div className="space-y-1 text-[11px] text-slate-600 dark:text-slate-300">
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Ingestion:</span>
              <span className="font-mono text-red-600 dark:text-red-400 font-semibold">Live Feeds + Crawl</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Memory:</span>
              <span className="font-mono text-red-600 dark:text-red-400 font-semibold">Memento + Forecast</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Agent:</span>
              <span className="font-mono text-red-600 dark:text-red-400 font-semibold">Multi-Tool ReAct</span>
            </div>
          </div>
        </div>

        <div className="p-4 border-t border-slate-200/90 dark:border-red-950/60 flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-red-600 to-rose-600 flex items-center justify-center text-white font-extrabold text-xs uppercase flex-shrink-0 shadow-sm shadow-red-500/20">
              {user?.name ? user.name[0] : 'A'}
            </div>
            <div className="truncate">
              <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                {user?.name || 'Workspace Guest'}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {user?.email || 'Sign in for admin controls'}
              </p>
            </div>
          </div>
          {!user && (
            <Link
              to="/login"
              onClick={onClose}
              className="px-2.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[11px] font-bold flex items-center gap-1 flex-shrink-0"
            >
              <LogIn className="w-3 h-3" />
              Sign In
            </Link>
          )}
        </div>
      </aside>
    </>
  );
};
