import React, { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Header } from './Header';

const titleMap = {
  '/': 'Executive Live Dashboard',
  '/agent': 'Autonomous AI Market Agent',
  '/discover': 'Real-Time Trend Discovery Pipeline',
  '/explorer': 'Trend Explorer, Comparison & Forecasts',
  '/signals': 'Live Signals & Entity Explorer',
  '/competitors': 'Competitor Intelligence & Diff Monitor',
  '/insights': 'AI Market Insights',
  '/alerts': 'Watchlist Alerts & Automated Scheduler',
  '/sources': 'Live Source Feeds & Registry',
  '/reports': 'AI Intelligence Reports',
  '/settings': 'System Settings, RBAC & Integrations'
};

export const Layout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();

  const currentTitle = titleMap[location.pathname] || 'MarketSignal AI';

  return (
    <div className="min-h-screen bg-[#fafafa] dark:bg-[#0f0507] text-slate-900 dark:text-slate-100 flex transition-colors duration-200">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex-1 flex flex-col min-w-0 lg:pl-72">
        <Header
          onOpenSidebar={() => setSidebarOpen(true)}
          pageTitle={currentTitle}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
