import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Layout } from './components/layout/Layout';
import { DashboardPage } from './pages/DashboardPage';
import { AgentPage } from './pages/AgentPage';
import { DiscoverTrendsPage } from './pages/DiscoverTrendsPage';
import { TrendExplorerPage } from './pages/TrendExplorerPage';
import { SignalsExplorerPage } from './pages/SignalsExplorerPage';
import { CompetitorIntelligencePage } from './pages/CompetitorIntelligencePage';
import { MarketInsightsPage } from './pages/MarketInsightsPage';
import { AlertsPage } from './pages/AlertsPage';
import { SourcesPage } from './pages/SourcesPage';
import { AIReportsPage } from './pages/AIReportsPage';
import { SettingsPage } from './pages/SettingsPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { NotificationProvider } from './context/NotificationContext';

export default function App() {
  return (
    <ThemeProvider>
      <NotificationProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />

              <Route path="/" element={<Layout />}>
                <Route index element={<DashboardPage />} />
                <Route path="agent" element={<AgentPage />} />
                <Route path="discover" element={<DiscoverTrendsPage />} />
                <Route path="explorer" element={<TrendExplorerPage />} />
                <Route path="signals" element={<SignalsExplorerPage />} />
                <Route path="competitors" element={<CompetitorIntelligencePage />} />
                <Route path="insights" element={<MarketInsightsPage />} />
                <Route path="alerts" element={<AlertsPage />} />
                <Route path="sources" element={<SourcesPage />} />
                <Route path="reports" element={<AIReportsPage />} />
                <Route path="settings" element={<SettingsPage />} />
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </NotificationProvider>
    </ThemeProvider>
  );
}
