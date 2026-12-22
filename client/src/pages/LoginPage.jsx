import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Brain, Lock, Mail, ArrowRight, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';
import { authAPI } from '../services/api';

export const LoginPage = () => {
  const navigate = useNavigate();
  const { login, guestLogin } = useAuth();
  const { showSuccess, showError } = useNotification();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [quickLoading, setQuickLoading] = useState(false);
  const [guestLoginEnabled, setGuestLoginEnabled] = useState(false);

  useEffect(() => {
    authAPI.getConfig()
      .then((res) => setGuestLoginEnabled(Boolean(res?.guestLoginEnabled)))
      .catch(() => setGuestLoginEnabled(false));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(email, password);
      showSuccess('Signed in to MarketSignal AI!');
      navigate('/');
    } catch (err) {
      showError(err.message || 'Login failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickSignIn = async () => {
    setQuickLoading(true);
    try {
      await guestLogin();
      showSuccess('Signed in as Lead Analyst!');
      navigate('/');
    } catch (err) {
      showError(err.message || 'Sign-in failed.');
    } finally {
      setQuickLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#fafafa] dark:bg-[#0f0507] flex flex-col justify-center py-12 sm:px-6 lg:px-8 text-slate-900 dark:text-white transition-colors duration-200">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-tr from-red-600 via-rose-600 to-red-500 text-white shadow-xl shadow-red-500/30 mb-4">
          <Brain className="w-8 h-8" />
        </div>
        <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
          MarketSignal AI
        </h2>
        <p className="mt-1 text-xs sm:text-sm text-red-600 font-bold">
          Real-Time Market Intelligence & Autonomous Agent
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4 sm:px-0">
        <div className="bg-white dark:bg-[#180a0e] border border-slate-200/90 dark:border-red-950/60 rounded-3xl p-6 sm:p-8 shadow-xl space-y-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="analyst@marketsignal.ai"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-red-950/60 bg-slate-50 dark:bg-red-950/20 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-red-500"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-red-950/60 bg-slate-50 dark:bg-red-950/20 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-red-500"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-md shadow-red-500/25 transition-colors disabled:opacity-50"
            >
              {loading ? 'Authenticating...' : 'Sign In'}
            </button>
          </form>

          {guestLoginEnabled && (
            <>
              <div className="relative flex items-center justify-center">
                <div className="border-t border-slate-200 dark:border-red-950/60 w-full" />
                <span className="bg-white dark:bg-[#180a0e] px-3 text-[11px] uppercase tracking-wider text-slate-400 font-bold absolute">
                  Local Workspace Access
                </span>
              </div>

              <button
                type="button"
                onClick={handleQuickSignIn}
                disabled={quickLoading}
                className="w-full py-2.5 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/70 dark:bg-red-950/30 hover:bg-red-100 text-red-700 dark:text-red-300 text-xs font-bold transition-all flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                <ShieldCheck className="w-4 h-4" />
                {quickLoading ? 'Signing In...' : 'Sign In as Lead Analyst'}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </>
          )}

          <p className="text-center text-xs text-slate-500 dark:text-slate-400">
            Need an account?{' '}
            <Link to="/register" className="text-red-600 hover:text-red-700 font-bold">
              Register Analyst Access
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};
